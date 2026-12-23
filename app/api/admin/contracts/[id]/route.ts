
import { connection, NextResponse } from "next/server";
import mongoose from "mongoose";

import dbConnect from "../../../../lib/mongodb";
import { requireAdmin } from "../../../../lib/require-admin";
import Contract from "../../../../lib/models/Contract";
import { voidCodevibeEnvelope } from "../../../../lib/contracts/codevibe";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(
  request: Request,
  { params }: RouteContext,
) {
 const adminError = await requireAdmin(request);

  if (adminError) {
    return adminError;
  }

  try {
    await connection();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid contract ID." },
        { status: 400 },
      );
    }

    let body: { reason?: string };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "A deletion reason is required." },
        { status: 400 },
      );
    }

    const reason =
      typeof body.reason === "string" ? body.reason.trim() : "";

    if (!reason) {
      return NextResponse.json(
        { error: "Please provide a reason for deleting this contract." },
        { status: 400 },
      );
    }

    if (reason.length > 500) {
      return NextResponse.json(
        { error: "The deletion reason cannot exceed 500 characters." },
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
        { error: "Contract not found." },
        { status: 404 },
      );
    }

    const envelopeId = contract.signing?.envelopeId;
    const providerStatus = contract.signing?.providerStatus;

    const terminalProviderStatuses = [
      "completed",
      "declined",
      "expired",
      "voided",
    ];

    const alreadyTerminal =
      terminalProviderStatuses.includes(providerStatus ?? "") ||
      contract.status === "fully_signed" ||
      contract.status === "declined" ||
      contract.status === "expired" ||
      contract.status === "cancelled";

    // Void an active signing envelope before soft-deleting the contract.
    if (envelopeId && !alreadyTerminal) {
      try {
        await voidCodevibeEnvelope(
          envelopeId,
          reason,
        );

        contract.signing.providerStatus = "voided";
        contract.status = "cancelled";
      } catch (error) {
        console.error(
          "Failed to void Codevibe envelope before contract deletion:",
          error,
        );

        return NextResponse.json(
          {
            error:
              "The signing envelope could not be voided. The contract has not been deleted. Please refresh its signing status and try again.",
          },
          { status: 502 },
        );
      }
    } else if (
      !envelopeId &&
      ["sent_for_signing", "client_signed"].includes(contract.status)
    ) {
      return NextResponse.json(
        {
          error:
            "This contract appears to be awaiting a signature, but its signing envelope ID is missing. The contract has not been deleted.",
        },
        { status: 409 },
      );
    }

    contract.deletedAt = new Date();
    contract.deletedBy = "admin";
    contract.deletionReason = reason;

    await contract.save();

    return NextResponse.json({
      success: true,
      message: "Contract soft-deleted successfully.",
    });
  } catch (error) {
    console.error("Admin contract deletion error:", error);

    return NextResponse.json(
      { error: "Unable to delete this contract." },
      { status: 500 },
    );
  }
}
