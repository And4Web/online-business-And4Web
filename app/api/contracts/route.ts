
import { connection, NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "../../lib/auth";
import dbConnect from "../../lib/mongodb";
import Contract from "../../lib/models/Contract";

export async function GET() {
  try {
    await connection();

    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Please sign in to view your contracts." },
        { status: 401 },
      );
    }

    await dbConnect();

    const contracts = await Contract.find({
      userId: session.user.id,
      status: "fully_signed",
      deletedAt: null,
      "pdf.finalSigned.storageKey": { $exists: true, $ne: null },
    })
      .select(
        [
          "contractNumber",
          "project.title",
          "terms.amount",
          "terms.currency",
          "signing.completedAt",
          "pdf.finalSigned.fileName",
          "createdAt",
        ].join(" "),
      )
      .sort({ createdAt: -1 })
      .lean();

    const results = contracts.map((contract) => ({
      id: contract._id.toString(),
      contractNumber: contract.contractNumber,
      projectTitle: contract.project.title,
      amount: contract.terms.amount,
      currency: contract.terms.currency,
      completedAt: contract.signing?.completedAt ?? null,
      fileName: contract.pdf?.finalSigned?.fileName ?? null,
      createdAt: contract.createdAt,
    }));

    return NextResponse.json({
      success: true,
      contracts: results,
    });
  } catch (error) {
    console.error("Customer contracts fetch error:", error);

    return NextResponse.json(
      { error: "Unable to load your contracts." },
      { status: 500 },
    );
  }
}
