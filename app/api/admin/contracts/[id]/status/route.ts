import { connection, NextResponse } from "next/server";
import mongoose from "mongoose";
import { PutObjectCommand } from "@aws-sdk/client-s3";

import dbConnect from "../../../../../lib/mongodb";
import { requireAdmin } from "../../../../../lib/require-admin";
import Contract from "../../../../../lib/models/Contract";
import {
  getStorageClient,
  getStorageConfig,
} from "../../../../../lib/storage/client";
import {
  getCodevibeEnvelope,
  downloadSealedContract,
  downloadCodevibeAuditTrail,
} from "../../../../../lib/contracts/codevibe";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type ProviderRecipient = {
  id?: string;
  order?: number;
  status?: string;
  actedAt?: string;
};

type ProviderEnvelope = {
  id?: string;
  status?: string;
  completedAt?: string;
  recipients?: ProviderRecipient[];
  documents?: Array<{ id?: string }>;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseDate(value?: string): Date | null {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

export async function POST(request: Request, context: RouteContext) {
  await connection();

  try {
    const authError = await requireAdmin(request);

    if (authError) {
      return authError;
    }

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { ok: false, message: "Invalid contract ID." },
        { status: 400 },
      );
    }

    await dbConnect();

    const contract = await Contract.findOne({
      _id: id,
      deletedAt: null,
    });

    if (!contract) {
      return NextResponse.json(
        { ok: false, message: "Contract not found." },
        { status: 404 },
      );
    }

    const envelopeId = contract.signing?.envelopeId;
    const documentId = contract.signing?.documentId;

    if (!envelopeId || !documentId) {
      return NextResponse.json(
        {
          ok: false,
          message: "This contract has no Codevibe signing envelope.",
        },
        { status: 400 },
      );
    }

    // Retrieve the latest envelope state from Codevibe.
    const providerResponse: unknown = await getCodevibeEnvelope(envelopeId);

    if (!isObject(providerResponse)) {
      throw new Error("Invalid response received from Codevibe.");
    }

    // Support either a direct envelope or an { envelope: ... } response.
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

    const clientSigned = clientRecipient?.status === "signed";
    const adminSigned = adminRecipient?.status === "signed";

    contract.signing.providerStatus = providerStatus;
    contract.signing.lastCheckedAt = new Date();

    if (clientSigned && clientRecipient?.actedAt) {
      contract.signing.clientSignedAt =
        parseDate(clientRecipient.actedAt) || contract.signing.clientSignedAt;
    }

    if (providerStatus === "completed") {
      // Both signers must have signed before we accept completion.
      if (!clientSigned || !adminSigned) {
        throw new Error(
          "Codevibe reports completion, but both signer records are not marked signed. Please check the provider envelope.",
        );
      }

      // Download and store whichever completed files are still missing.
      const needsSignedPdf = !contract.pdf?.finalSigned?.storageKey;
      const needsAuditTrail = !contract.pdf?.auditTrail?.storageKey;

      if (needsSignedPdf || needsAuditTrail) {
        const [signedPdf, auditPdf] = await Promise.all([
          needsSignedPdf
            ? downloadSealedContract(envelopeId, documentId)
            : Promise.resolve(null),

          needsAuditTrail
            ? downloadCodevibeAuditTrail(envelopeId)
            : Promise.resolve(null),
        ]);

        const completedAt = parseDate(envelope.completedAt) || new Date();

        const year = completedAt.getFullYear();
        const contractNumber = contract.contractNumber;

        const finalStorageKey = `contracts/final-signed/${year}/${contractNumber}.pdf`;

        const auditStorageKey = `contracts/audit/${year}/${contractNumber}.pdf`;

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
    } else if (providerStatus === "sent" || providerStatus === "in_progress") {
      contract.status = "sent_for_signing";
    }

    await contract.save();

    return NextResponse.json(
      {
        ok: true,
        message: "Contract signing status refreshed.",
        contract: {
          id: contract._id.toString(),
          contractNumber: contract.contractNumber,
          status: contract.status,
          providerStatus,
          clientSigned,
          adminSigned,
          completedAt: contract.signing.completedAt,
          hasFinalSignedPdf: Boolean(contract.pdf?.finalSigned?.storageKey),
          hasAuditTrail: Boolean(contract.pdf?.auditTrail?.storageKey),
        },
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Contract signing status refresh failed:", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to refresh contract signing status.",
      },
      { status: 500 },
    );
  }
}
