
import { connection, NextResponse } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import mongoose from "mongoose";

import dbConnect from "../../../../../lib/mongodb";
import { requireAdmin } from "../../../../../lib/require-admin";
import Contract from "../../../../../lib/models/Contract";
import {
  getStorageClient,
  getStorageConfig,
} from "../../../../../lib/storage/client";

type DownloadType = "original" | "final" | "audit";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  request: Request,
  context: RouteContext,
) {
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

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "original";

    if (
      type !== "original" &&
      type !== "final" &&
      type !== "audit"
    ) {
      return NextResponse.json(
        { ok: false, message: "Invalid download type." },
        { status: 400 },
      );
    }

    await dbConnect();

    const contract = await Contract.findOne({
      _id: id,
      deletedAt: null,
    }).lean();

    if (!contract) {
      return NextResponse.json(
        { ok: false, message: "Contract not found." },
        { status: 404 },
      );
    }

    let file: {
      storageKey: string;
      fileName: string;
    } | null = null;

    if (type === "original" && contract.pdf?.original) {
      file = contract.pdf.original;
    } else if (type === "final" && contract.pdf?.finalSigned) {
      file = contract.pdf.finalSigned;
    } else if (type === "audit" && contract.pdf?.auditTrail) {
      file = contract.pdf.auditTrail;
    }

    if (!file?.storageKey) {
      return NextResponse.json(
        {
          ok: false,
          message: "This PDF is not available yet.",
        },
        { status: 404 },
      );
    }

    const config = getStorageConfig();
    const storageClient = getStorageClient();

    const safeFileName = file.fileName.replace(
      /[^a-zA-Z0-9._-]/g,
      "_",
    );

    const command = new GetObjectCommand({
      Bucket: config.bucket,
      Key: file.storageKey,
      ResponseContentType: "application/pdf",
      ResponseContentDisposition: `attachment; filename="${safeFileName}"`,
    });

    const downloadUrl = await getSignedUrl(
      storageClient,
      command,
      { expiresIn: 60 },
    );

    return NextResponse.json(
      {
        ok: true,
        downloadUrl,
        expiresIn: 60,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Admin contract PDF download failed:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Unable to prepare the contract download.",
      },
      { status: 500 },
    );
  }
}
