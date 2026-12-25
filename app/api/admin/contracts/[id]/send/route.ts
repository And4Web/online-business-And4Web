import { connection, NextResponse } from "next/server";
import mongoose from "mongoose";
import { GetObjectCommand } from "@aws-sdk/client-s3";

import dbConnect from "../../../../../lib/mongodb";
import { requireAdmin } from "../../../../../lib/require-admin";
import Contract from "../../../../../lib/models/Contract";
import {
  getStorageClient,
  getStorageConfig,
} from "../../../../../lib/storage/client";
import { createCodevibeEnvelope } from "../../../../../lib/contracts/codevibe";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function getObject(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  return value as Record<string, unknown>;
}

function getId(value: unknown): string | null {
  const object = getObject(value);

  return typeof object?.id === "string" ? object.id : null;
}

function getOrder(value: unknown): number | null {
  const object = getObject(value);

  return typeof object?.order === "number" ? object.order : null;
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

    if (contract.status !== "generated") {
      return NextResponse.json(
        {
          ok: false,
          message: "Only newly generated contracts can be sent for signature.",
        },
        { status: 409 },
      );
    }

    if (contract.signing?.envelopeId) {
      return NextResponse.json(
        {
          ok: false,
          message: "This contract already has a signing envelope.",
        },
        { status: 409 },
      );
    }

    const originalPdf = contract.pdf?.original;

    if (!originalPdf?.storageKey) {
      return NextResponse.json(
        {
          ok: false,
          message: "The original contract PDF is not available.",
        },
        { status: 404 },
      );
    }

    const adminName = process.env.CONTRACT_SIGNER_NAME;
    const adminEmail = process.env.CONTRACT_SIGNER_EMAIL;

    if (!adminName || !adminEmail || !process.env.SIGN_API_KEY) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Codevibe signing configuration is incomplete. Check the server environment variables.",
        },
        { status: 500 },
      );
    }

    if (
      typeof contract.signing?.signaturePageIndex !== "number" ||
      !Number.isInteger(contract.signing.signaturePageIndex)
    ) {
      return NextResponse.json(
        {
          ok: false,
          message: "The contract signature page has not been configured.",
        },
        { status: 400 },
      );
    }

    // Retrieve the private original PDF from Backblaze B2.
    const storageClient = getStorageClient();
    const storageConfig = getStorageConfig();

    const storedObject = await storageClient.send(
      new GetObjectCommand({
        Bucket: storageConfig.bucket,
        Key: originalPdf.storageKey,
      }),
    );

    if (!storedObject.Body) {
      throw new Error("Unable to retrieve the original contract PDF.");
    }

    const pdfBuffer = Buffer.from(
      await storedObject.Body.transformToByteArray(),
    );

    if (
      pdfBuffer.length < 5 ||
      pdfBuffer.subarray(0, 5).toString("ascii") !== "%PDF-"
    ) {
      throw new Error("The stored contract is not a valid PDF.");
    }

    if (pdfBuffer.length > 10 * 1024 * 1024) {
      throw new Error(
        "The contract PDF exceeds Codevibe Free's 10 MB file limit.",
      );
    }

    // Create and send the Codevibe signing envelope.
    // Customer signs first; Anand signs second.
    const envelope = await createCodevibeEnvelope({
      contractId: contract._id.toString(),
      contractNumber: contract.contractNumber,
      pdfBuffer,
      signaturePageIndex: contract.signing.signaturePageIndex,
      client: {
        name: contract.customer.name,
        email: contract.customer.email,
      },
      admin: {
        name: adminName,
        email: adminEmail,
      },
    });

    const envelopeData = getObject(envelope);

    if (!envelopeData || typeof envelopeData.id !== "string") {
      throw new Error("Codevibe did not return a valid envelope ID.");
    }

    const documents = Array.isArray(envelopeData.documents)
      ? envelopeData.documents
      : [];

    const recipients = Array.isArray(envelopeData.recipients)
      ? envelopeData.recipients
      : [];

    const documentId = getId(documents[0]);

    const clientRecipient = recipients.find(
      (recipient) => getOrder(recipient) === 1,
    );

    const adminRecipient = recipients.find(
      (recipient) => getOrder(recipient) === 2,
    );

    const clientRecipientId = getId(clientRecipient);
    const adminRecipientId = getId(adminRecipient);

    if (!documentId || !clientRecipientId || !adminRecipientId) {
      throw new Error(
        "Codevibe returned an incomplete envelope. The document ID and both recipient IDs are required.",
      );
    }


    // Save the provider references in our own contract record.
    contract.signing.envelopeId = envelopeData.id;
    contract.signing.documentId = documentId;
    contract.signing.clientRecipientId = clientRecipientId;
    contract.signing.adminRecipientId = adminRecipientId;
    contract.signing.providerStatus =
      typeof envelopeData.status === "string" ? envelopeData.status : "sent";
    contract.signing.sentAt = new Date();
    contract.status = "sent_for_signing";

    await contract.save();

    return NextResponse.json(
      {
        ok: true,
        message: "Contract sent to the customer for signature.",
        contract: {
          id: contract._id.toString(),
          contractNumber: contract.contractNumber,
          status: contract.status,
          envelopeId: contract.signing.envelopeId,
          providerStatus: contract.signing.providerStatus,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Sending contract for signature failed:", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to send the contract for signature.",
      },
      { status: 500 },
    );
  }
}
