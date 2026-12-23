
import { connection, NextResponse } from "next/server";
import { headers } from "next/headers";
import mongoose from "mongoose";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { auth } from "../../../../lib/auth";
import dbConnect from "../../../../lib/mongodb";
import Contract from "../../../../lib/models/Contract";
import {
  getStorageClient,
  getStorageConfig,
} from "../../../../lib/storage/client";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  request: Request,
  { params }: RouteContext,
) {
  try {
    await connection();

    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Please sign in to download your contract." },
        { status: 401 },
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid contract ID." },
        { status: 400 },
      );
    }

    await dbConnect();

    const contract = await Contract.findOne({
      _id: id,
      userId: session.user.id,
      status: "fully_signed",
      deletedAt: null,
    }).select("pdf.finalSigned contractNumber");

    const storageKey = contract?.pdf?.finalSigned?.storageKey;

    if (!contract || !storageKey) {
      return NextResponse.json(
        { error: "Signed contract not found." },
        { status: 404 },
      );
    }

    const config = getStorageConfig();
    const client = getStorageClient();

    const command = new GetObjectCommand({
      Bucket: config.bucket,
      Key: storageKey,
      ResponseContentType: "application/pdf",
      ResponseContentDisposition: `attachment; filename="${contract.contractNumber}.pdf"`,
    });

    const downloadUrl = await getSignedUrl(client, command, {
      expiresIn: 60,
    });

    return NextResponse.json({
      success: true,
      downloadUrl,
      expiresIn: 60,
    });
  } catch (error) {
    console.error("Customer contract download error:", error);

    return NextResponse.json(
      { error: "Unable to download this contract." },
      { status: 500 },
    );
  }
}
