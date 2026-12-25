import { connection, NextResponse } from "next/server";
import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";

import dbConnect from "../../../lib/mongodb";
import Contract from "../../../lib/models/Contract";
import {
  getStorageClient,
  getStorageConfig,
} from "../../../lib/storage/client";
import {
  getCodevibeEnvelope,
  downloadSealedContract,
  downloadCodevibeAuditTrail,
} from "../../../lib/contracts/codevibe";

type ProviderRecipient = {
  id?: string;
  order?: number;
  status?: string;
  actedAt?: string | null;
};

type ProviderEnvelope = {
  id?: string;
  status?: string;
  completedAt?: string | null;
  recipients?: ProviderRecipient[];
};

function isObject(
  value: unknown,
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseDate(value?: string | null): Date | null {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function verifyWebhookSignature(
  secret: string,
  header: string | null,
  rawBody: string,
): boolean {
  if (!header) return false;

  const parts = Object.fromEntries(
    header.split(",").map((part) => {
      const [key, value] = part.trim().split("=", 2);
      return [key, value];
    }),
  );

  const timestamp = parts.t;
  const signature = parts.v1;

  if (
    !timestamp ||
    !/^\d+$/.test(timestamp) ||
    !signature ||
    !/^[a-f0-9]{64}$/i.test(signature)
  ) {
    return false;
  }

  const timestampNumber = Number(timestamp);

  if (
    !Number.isSafeInteger(timestampNumber) ||
    Math.abs(Date.now() / 1000 - timestampNumber) > 300
  ) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest();

  const received = Buffer.from(signature, "hex");

  return (
    received.length === expected.length &&
    timingSafeEqual(received, expected)
  );
}

export async function POST(request: Request) {
  try {
    await connection();

    const secret = process.env.SIGN_WEBHOOK_SECRET;

    if (!secret) {
      console.error("Missing SIGN_WEBHOOK_SECRET.");

      return NextResponse.json(
        { ok: false, message: "Webhook configuration is incomplete." },
        { status: 500 },
      );
    }

    const rawBody = await request.text();

    if (rawBody.length > 1024 * 1024) {
      return NextResponse.json(
        { ok: false, message: "Webhook payload is too large." },
        { status: 413 },
      );
    }

    const signature = request.headers.get(
      "x-codevibe-signature",
    );

    if (!verifyWebhookSignature(secret, signature, rawBody)) {
      return NextResponse.json(
        { ok: false, message: "Invalid webhook signature." },
        { status: 401 },
      );
    }

    let event: Record<string, unknown>;

    try {
      const parsed: unknown = JSON.parse(rawBody);

      if (!isObject(parsed)) {
        throw new Error("Invalid webhook payload.");
      }

      event = parsed;
    } catch {
      return NextResponse.json(
        { ok: false, message: "Invalid webhook JSON." },
        { status: 400 },
      );
    }

    const deliveryId = event.id;
    const eventType = event.type;

    if (
      typeof deliveryId !== "string" ||
      typeof eventType !== "string"
    ) {
      return NextResponse.json(
        { ok: false, message: "Missing webhook event information." },
        { status: 400 },
      );
    }

    const headerDeliveryId = request.headers.get(
      "x-codevibe-delivery",
    );

    if (headerDeliveryId !== deliveryId) {
      return NextResponse.json(
        { ok: false, message: "Webhook delivery ID mismatch." },
        { status: 400 },
      );
    }

    // Codevibe's test event has no envelope.
    if (eventType === "webhook.test") {
      return new NextResponse(null, { status: 204 });
    }

    const supportedEvents = [
      "recipient.signed",
      "envelope.completed",
      "envelope.declined",
      "envelope.expired",
      "envelope.voided",
    ];

    if (!supportedEvents.includes(eventType)) {
      return new NextResponse(null, { status: 204 });
    }

    const eventData = isObject(event.data)
      ? event.data
      : null;

    const eventEnvelope = eventData &&
      isObject(eventData.envelope)
      ? eventData.envelope
      : null;

    const envelopeId = eventEnvelope?.id;

    if (typeof envelopeId !== "string") {
      return NextResponse.json(
        { ok: false, message: "Missing envelope ID." },
        { status: 400 },
      );
    }

    await dbConnect();

    const contract = await Contract.findOne({
      "signing.envelopeId": envelopeId,
      deletedAt: null,
    });

    // Ignore envelopes that do not belong to this application.
    if (!contract) {
      return new NextResponse(null, { status: 204 });
    }

    const processedIds =
      contract.signing.webhookDeliveryIds ?? [];

    if (processedIds.includes(deliveryId)) {
      return new NextResponse(null, { status: 204 });
    }

    if (!contract.signing.documentId) {
      throw new Error("Contract document ID is missing.");
    }

    // Always check the latest provider state instead of trusting
    // an individual event's potentially outdated status.
    const providerResponse: unknown =
      await getCodevibeEnvelope(envelopeId);

    if (!isObject(providerResponse)) {
      throw new Error("Invalid response received from Codevibe.");
    }

    const envelopeValue = isObject(providerResponse.envelope)
      ? providerResponse.envelope
      : providerResponse;

    const envelope = envelopeValue as ProviderEnvelope;

    if (typeof envelope.status !== "string") {
      throw new Error("Codevibe response is missing envelope status.");
    }

    const providerStatus = envelope.status;

    const recipients = Array.isArray(envelope.recipients)
      ? envelope.recipients
      : [];

    const clientRecipient = recipients.find(
      (recipient) => recipient.order === 1,
    );

    const adminRecipient = recipients.find(
      (recipient) => recipient.order === 2,
    );

    const clientSigned =
      clientRecipient?.status === "signed";

    const adminSigned =
      adminRecipient?.status === "signed";

    contract.signing.providerStatus = providerStatus;
    contract.signing.lastCheckedAt = new Date();

    if (clientSigned && clientRecipient?.actedAt) {
      contract.signing.clientSignedAt =
        parseDate(clientRecipient.actedAt) ||
        contract.signing.clientSignedAt;
    }

    if (providerStatus === "completed") {
      if (!clientSigned || !adminSigned) {
        throw new Error(
          "Codevibe reports completion, but both signers are not marked signed.",
        );
      }

      const needsSignedPdf =
        !contract.pdf?.finalSigned?.storageKey;

      const needsAuditTrail =
        !contract.pdf?.auditTrail?.storageKey;

      if (needsSignedPdf || needsAuditTrail) {
        const [signedPdf, auditPdf] = await Promise.all([
          needsSignedPdf
            ? downloadSealedContract(
                envelopeId,
                contract.signing.documentId,
              )
            : Promise.resolve(null),

          needsAuditTrail
            ? downloadCodevibeAuditTrail(envelopeId)
            : Promise.resolve(null),
        ]);

        const completedAt =
          parseDate(envelope.completedAt) || new Date();

        const year = completedAt.getFullYear();
        const contractNumber = contract.contractNumber;

        const finalStorageKey =
          `contracts/final-signed/${year}/${contractNumber}.pdf`;

        const auditStorageKey =
          `contracts/audit/${year}/${contractNumber}.pdf`;

        const storageClient = getStorageClient();
        const storageConfig = getStorageConfig();

        const uploads: Promise<unknown>[] = [];

        if (signedPdf) {
          uploads.push(
            storageClient.send(
              new PutObjectCommand({
                Bucket: storageConfig.bucket,
                Key: finalStorageKey,
                Body: signedPdf,
                ContentType: "application/pdf",
                Metadata: {
                  contractNumber,
                  documentType: "fully-signed-contract",
                },
              }),
            ),
          );
        }

        if (auditPdf) {
          uploads.push(
            storageClient.send(
              new PutObjectCommand({
                Bucket: storageConfig.bucket,
                Key: auditStorageKey,
                Body: auditPdf,
                ContentType: "application/pdf",
                Metadata: {
                  contractNumber,
                  documentType: "signing-audit-trail",
                },
              }),
            ),
          );
        }

        await Promise.all(uploads);

        if (signedPdf) {
          contract.pdf.finalSigned = {
            storageKey: finalStorageKey,
            fileName: `Nexora-${contractNumber}-fully-signed.pdf`,
            contentType: "application/pdf",
            fileSize: signedPdf.length,
            uploadedAt: new Date(),
          };
        }

        if (auditPdf) {
          contract.pdf.auditTrail = {
            storageKey: auditStorageKey,
            fileName: `Nexora-${contractNumber}-audit-trail.pdf`,
            contentType: "application/pdf",
            fileSize: auditPdf.length,
            uploadedAt: new Date(),
          };
        }
      }

      contract.status = "fully_signed";
      contract.signing.completedAt =
        parseDate(envelope.completedAt) || new Date();
    } else if (providerStatus === "declined") {
      contract.status = "declined";
    } else if (providerStatus === "expired") {
      contract.status = "expired";
    } else if (providerStatus === "voided") {
      contract.status = "cancelled";
    } else if (clientSigned && !adminSigned) {
      contract.status = "client_signed";
    } else if (
      providerStatus === "sent" ||
      providerStatus === "in_progress"
    ) {
      contract.status = "sent_for_signing";
    }

    // Save the processed delivery ID to prevent duplicate processing.
    contract.signing.webhookDeliveryIds = [
      ...processedIds,
      deliveryId,
    ].slice(-500);

    await contract.save();

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Codevibe webhook processing failed:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Unable to process the Codevibe webhook.",
      },
      { status: 500 },
    );
  }
}