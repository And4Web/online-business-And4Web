
import { connection, NextResponse } from "next/server";
import dbConnect from "../../../lib/mongodb";
import Contract from "../../../lib/models/Contract";
import { requireAdmin } from "../../../lib/require-admin";
import { createContract } from "../../../lib/contracts/createContract";

// export const runtime = "nodejs";

export async function GET(request: Request) {
  await connection();

  try {
    const authError = await requireAdmin(request);

    if (authError) {
      return authError;
    }

    await dbConnect();

    const contracts = await Contract.find({
      deletedAt: null,
    })
      .select(
        [
          "contractNumber",
          "userId",
          "customer",
          "project",
          "terms.amount",
          "terms.currency",
          "status",
          "pdf.original.fileName",
          "pdf.finalSigned.fileName",
          "signing.providerStatus",
          "signing.sentAt",
          "signing.completedAt",
          "createdAt",
          "updatedAt",
        ].join(" "),
      )
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const statusCounts = {
      draft: 0,
      generated: 0,
      sent_for_signing: 0,
      client_signed: 0,
      fully_signed: 0,
      declined: 0,
      expired: 0,
      cancelled: 0,
    };

    for (const contract of contracts) {
      const status = contract.status as keyof typeof statusCounts;

      if (status in statusCounts) {
        statusCounts[status]++;
      }
    }

    return NextResponse.json(
      {
        ok: true,
        count: contracts.length,
        statusCounts,
        contracts: contracts.map((contract) => ({
          ...contract,
          id: contract._id.toString(),
          _id: undefined,
          __v: undefined,
        })),
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Admin contract listing failed:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Unable to retrieve contracts.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  await connection();

  try {
    const authError = await requireAdmin(request);

    if (authError) {
      return authError;
    }

    const body: unknown = await request.json();

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, message: "Invalid request data." },
        { status: 400 },
      );
    }

    const input = body as Record<string, unknown>;

    const customer =
      input.customer && typeof input.customer === "object"
        ? (input.customer as Record<string, unknown>)
        : null;

    const project =
      input.project && typeof input.project === "object"
        ? (input.project as Record<string, unknown>)
        : null;

    const terms =
      input.terms && typeof input.terms === "object"
        ? (input.terms as Record<string, unknown>)
        : null;

    if (
      typeof input.userId !== "string" ||
      !input.userId.trim() ||
      !customer ||
      !project ||
      !terms
    ) {
      return NextResponse.json(
        {
          ok: false,
          message: "Customer, user ID, project and contract terms are required.",
        },
        { status: 400 },
      );
    }

    if (
      typeof customer.name !== "string" ||
      !customer.name.trim() ||
      typeof customer.email !== "string" ||
      !customer.email.trim() ||
      typeof project.title !== "string" ||
      !project.title.trim() ||
      typeof project.description !== "string" ||
      !project.description.trim()
    ) {
      return NextResponse.json(
        {
          ok: false,
          message: "Please provide valid customer and project details.",
        },
        { status: 400 },
      );
    }

    if (
      typeof terms.amount !== "number" ||
      !Number.isFinite(terms.amount) ||
      terms.amount < 0 ||
      typeof terms.currency !== "string" ||
      !terms.currency.trim() ||
      typeof terms.paymentTerms !== "string" ||
      !terms.paymentTerms.trim() ||
      typeof terms.timeline !== "string" ||
      !terms.timeline.trim() ||
      typeof terms.intellectualProperty !== "string" ||
      !terms.intellectualProperty.trim() ||
      typeof terms.termination !== "string" ||
      !terms.termination.trim() ||
      typeof terms.refundPolicy !== "string" ||
      !terms.refundPolicy.trim()
    ) {
      return NextResponse.json(
        {
          ok: false,
          message: "Please provide all required contract terms.",
        },
        { status: 400 },
      );
    }

    const email = customer.email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        {
          ok: false,
          message: "Please provide a valid customer email address.",
        },
        { status: 400 },
      );
    }

    const stringArray = (value: unknown): string[] => {
      if (!Array.isArray(value)) {
        return [];
      }

      return value.filter(
        (item): item is string =>
          typeof item === "string" && item.trim().length > 0,
      );
    };

    await dbConnect();

    const result = await createContract({
      userId: input.userId.trim(),
      createdBy: "admin",
      customer: {
        name: customer.name.trim(),
        email,
        address:
          typeof customer.address === "string"
            ? customer.address.trim()
            : "",
      },
      project: {
        title: project.title.trim(),
        description: project.description.trim(),
        deliverables: stringArray(project.deliverables),
        exclusions: stringArray(project.exclusions),
      },
      terms: {
        amount: terms.amount,
        currency: terms.currency.trim().toUpperCase(),
        paymentTerms: terms.paymentTerms.trim(),
        timeline: terms.timeline.trim(),
        revisions:
          typeof terms.revisions === "string"
            ? terms.revisions.trim()
            : "",
        intellectualProperty: terms.intellectualProperty.trim(),
        support:
          typeof terms.support === "string" ? terms.support.trim() : "",
        termination: terms.termination.trim(),
        refundPolicy: terms.refundPolicy.trim(),
        additionalTerms:
          typeof terms.additionalTerms === "string"
            ? terms.additionalTerms.trim()
            : "",
      },
    });

    return NextResponse.json(
      {
        ok: true,
        message: "Contract created successfully.",
        contract: result,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Admin contract creation failed:", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to create the contract.",
      },
      { status: 500 },
    );
  }
}
