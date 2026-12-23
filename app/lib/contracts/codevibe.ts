
import "server-only";

const DEFAULT_SIGN_URL = "https://sign.codevibe.in/api";

function getConfig() {
  const apiKey = process.env.SIGN_API_KEY;

  if (!apiKey) {
    throw new Error("Missing environment variable: SIGN_API_KEY");
  }

  const baseUrl = (
    process.env.SIGN_API_URL || DEFAULT_SIGN_URL
  ).replace(/\/+$/, "");

  return { apiKey, baseUrl };
}

async function codevibeRequest(
  path: string,
  options: RequestInit = {},
) {
  const { apiKey, baseUrl } = getConfig();

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      ...(options.headers || {}),
    },
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const message = await response.text();

    throw new Error(
      `Codevibe API error (${response.status}): ${message.slice(0, 1000)}`,
    );
  }

  return response;
}

type Signer = {
  name: string;
  email: string;
};

type CreateEnvelopeInput = {
  contractId: string;
  contractNumber: string;
  pdfBuffer: Buffer;
  signaturePageIndex: number;
  client: Signer;
  admin: Signer;
};

export async function createCodevibeEnvelope(
  input: CreateEnvelopeInput,
) {
  if (
    !input.pdfBuffer
      .subarray(0, 5)
      .equals(Buffer.from("%PDF-"))
  ) {
    throw new Error("The original contract is not a valid PDF.");
  }

  if (
    !Number.isInteger(input.signaturePageIndex) ||
    input.signaturePageIndex < 0
  ) {
    throw new Error("Invalid signature page index.");
  }

  const pdfBase64 = input.pdfBuffer.toString("base64");

  const payload = {
    title: `And4Web Contract ${input.contractNumber}`,

    message:
      "Please review and sign this project agreement. The client signs first, followed by the service provider.",

    send: true,
    routing: "sequential",

    reminders: {
      firstAfterDays: 3,
      everyDays: 3,
      max: 3,
    },

    documents: [
      {
        key: "contract",
        name: `And4Web-${input.contractNumber}.pdf`,
        content: pdfBase64,
      },
    ],

    recipients: [
      {
        key: "client",
        name: input.client.name,
        email: input.client.email,
        role: "signer",
        auth: "email_otp",
        order: 1,
      },
      {
        key: "admin",
        name: input.admin.name,
        email: input.admin.email,
        role: "signer",
        auth: "email_otp",
        order: 2,
      },
    ],

    fields: [
      {
        recipient: "client",
        document: "contract",
        type: "signature",
        page: input.signaturePageIndex,
        x: 55,
        y: 350,
        width: 200,
        height: 55,
        required: true,
        label: "Client signature",
      },
      {
        recipient: "admin",
        document: "contract",
        type: "signature",
        page: input.signaturePageIndex,
        x: 330,
        y: 350,
        width: 200,
        height: 55,
        required: true,
        label: "Service provider signature",
      },
    ],

    metadata: {
      contractId: input.contractId,
      contractNumber: input.contractNumber,
      source: "and4web",
    },
  };

  const response = await codevibeRequest("/v1/envelopes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": `And4Web-contract-${input.contractId}`,
    },
    body: JSON.stringify(payload),
  });

  return response.json();
}

export async function getCodevibeEnvelope(envelopeId: string) {
  const response = await codevibeRequest(
    `/v1/envelopes/${encodeURIComponent(envelopeId)}`,
  );

  return response.json();
}

export async function downloadSealedContract(
  envelopeId: string,
  documentId: string,
): Promise<Buffer> {
  const response = await codevibeRequest(
    `/v1/envelopes/${encodeURIComponent(envelopeId)}/documents/${encodeURIComponent(documentId)}?version=sealed`,
  );

  const buffer = Buffer.from(await response.arrayBuffer());

  if (!buffer.subarray(0, 5).equals(Buffer.from("%PDF-"))) {
    throw new Error("Codevibe did not return a valid sealed PDF.");
  }

  return buffer;
}

export async function downloadCodevibeAuditTrail(
  envelopeId: string,
): Promise<Buffer> {
  const response = await codevibeRequest(
    `/v1/envelopes/${encodeURIComponent(envelopeId)}/audit-trail`,
  );

  const buffer = Buffer.from(await response.arrayBuffer());

  if (!buffer.subarray(0, 5).equals(Buffer.from("%PDF-"))) {
    throw new Error("Codevibe did not return a valid audit-trail PDF.");
  }

  return buffer;
}

export async function voidCodevibeEnvelope(
  envelopeId: string,
  reason = "Contract cancelled by mutual agreement.",
) {
  const response = await codevibeRequest(
    `/v1/envelopes/${encodeURIComponent(envelopeId)}/void`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ reason }),
    },
  );

  return response.json();
}
