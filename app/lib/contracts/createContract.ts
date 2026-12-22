
import "server-only";

import { createElement } from "react";
import { randomBytes } from "crypto";
import { renderToBuffer } from "@react-pdf/renderer";
import { PDFDocument } from "pdf-lib";
import {
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

import dbConnect from "../mongodb";
import Contract from "../models/Contract";
import { getStorageClient, getStorageConfig } from "../storage/client";
import ContractDocument, {
  type ContractDocumentData,
} from "./ContractDocument";

export type CreateContractInput = {
  userId: string;
  createdBy: string;

  customer: {
    name: string;
    email: string;
    address?: string;
  };

  project: {
    title: string;
    description: string;
    deliverables: string[];
    exclusions: string[];
  };

  terms: {
    amount: number;
    currency: string;
    paymentTerms: string;
    timeline: string;
    revisions: string;
    intellectualProperty: string;
    support: string;
    termination: string;
    refundPolicy: string;
    additionalTerms: string;
  };
};

function createContractNumber() {
  const year = new Date().getFullYear();
  const random = randomBytes(4).toString("hex").toUpperCase();

  return `NX-C-${year}-${random}`;
}

export async function createContract(input: CreateContractInput) {
  if (!input.userId || !input.createdBy) {
    throw new Error("Customer and administrator IDs are required.");
  }

  if (
    !input.customer.name?.trim() ||
    !input.customer.email?.trim() ||
    !input.project.title?.trim() ||
    !input.project.description?.trim()
  ) {
    throw new Error("Customer and project details are incomplete.");
  }

  if (
    !Number.isFinite(input.terms.amount) ||
    input.terms.amount < 0 ||
    !/^[A-Z]{3}$/.test(input.terms.currency)
  ) {
    throw new Error("Invalid contract amount or currency.");
  }

  await dbConnect();

  const contractNumber = createContractNumber();
  const createdAt = new Date();

  const documentData: ContractDocumentData = {
    contractNumber,
    createdAt,
    customer: input.customer,
    project: input.project,
    terms: input.terms,
  };

 const pdfBuffer = await renderToBuffer(
  createElement(ContractDocument, {
    data: documentData,
  }) as Parameters<typeof renderToBuffer>[0],
);

  const pdfDocument = await PDFDocument.load(pdfBuffer);
  const pageCount = pdfDocument.getPageCount();

  if (pageCount < 1) {
    throw new Error("The contract PDF has no pages.");
  }

  const signaturePageIndex = pageCount - 1;

  // Leave sufficient room for Codevibe's PDF signing request.
  const MAX_PDF_SIZE = 15 * 1024 * 1024;

  if (pdfBuffer.length > MAX_PDF_SIZE) {
    throw new Error("The generated contract PDF exceeds the 15 MB limit.");
  }

  const year = createdAt.getFullYear();

  const storageKey =
    `contracts/original/${year}/${contractNumber}.pdf`;

  const config = getStorageConfig();
  const storageClient = getStorageClient();

  let uploaded = false;

  try {
    await storageClient.send(
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: storageKey,
        Body: pdfBuffer,
        ContentType: "application/pdf",
        ContentLength: pdfBuffer.length,
        Metadata: {
          contractnumber: contractNumber,
          type: "original-contract",
        },
      }),
    );

    uploaded = true;

    const contract = await Contract.create({
      contractNumber,

      userId: input.userId,

      customer: {
        name: input.customer.name.trim(),
        email: input.customer.email.trim().toLowerCase(),
        address: input.customer.address?.trim() || "",
      },

      project: input.project,
      terms: input.terms,

      status: "generated",

      pdf: {
        original: {
          storageKey,
          fileName: `${contractNumber}.pdf`,
          contentType: "application/pdf",
          fileSize: pdfBuffer.length,
          uploadedAt: createdAt,
        },
      },

      signing: {
        provider: "codevibe",
        signaturePageIndex,
      },

      createdBy: input.createdBy,
    });

    return {
      id: contract._id.toString(),
      contractNumber: contract.contractNumber,
      status: contract.status,
      signaturePageIndex,
      fileName: contract.pdf.original.fileName,
      fileSize: contract.pdf.original.fileSize,
      createdAt: contract.createdAt,
    };
  } catch (error) {
    if (uploaded) {
      try {
        await storageClient.send(
          new DeleteObjectCommand({
            Bucket: config.bucket,
            Key: storageKey,
          }),
        );
      } catch (cleanupError) {
        console.error(
          "Contract PDF cleanup failed:",
          cleanupError,
        );
      }
    }

    throw error;
  }
}
