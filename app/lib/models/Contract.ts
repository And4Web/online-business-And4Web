import mongoose, { Schema } from "mongoose";

const contractFileSchema = new Schema(
  {
    storageKey: { type: String, required: true },
    fileName: { type: String, required: true },
    contentType: { type: String, default: "application/pdf" },
    fileSize: { type: Number, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const contractSchema = new Schema(
  {
    contractNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    userId: {
      type: String,
      required: true,
      index: true,
    },

    customer: {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      address: { type: String, default: "" },
    },

    project: {
      title: { type: String, required: true, trim: true },
      description: { type: String, required: true },
      deliverables: { type: [String], default: [] },
      exclusions: { type: [String], default: [] },
    },

    terms: {
      amount: { type: Number, required: true, min: 0 },
      currency: { type: String, required: true, uppercase: true },
      paymentTerms: { type: String, required: true },
      timeline: { type: String, required: true },
      revisions: { type: String, default: "" },
      intellectualProperty: { type: String, default: "" },
      support: { type: String, default: "" },
      termination: { type: String, default: "" },
      refundPolicy: { type: String, default: "" },
      additionalTerms: { type: String, default: "" },
    },

    status: {
      type: String,
      enum: [
        "draft",
        "generated",
        "sent_for_signing",
        "client_signed",
        "fully_signed",
        "declined",
        "expired",
        "cancelled",
      ],
      default: "draft",
      index: true,
    },

    pdf: {
      original: { type: contractFileSchema, default: null },
      clientSigned: { type: contractFileSchema, default: null },
      finalSigned: { type: contractFileSchema, default: null },
      auditTrail: { type: contractFileSchema, default: null },
    },

    signing: {
      provider: {
        type: String,
        enum: ["codevibe"],
        default: "codevibe",
      },
      envelopeId: { type: String, default: null },
      documentId: { type: String, default: null },
      clientRecipientId: { type: String, default: null },
      adminRecipientId: { type: String, default: null },
      providerStatus: { type: String, default: null },
      sentAt: { type: Date, default: null },
      clientSignedAt: { type: Date, default: null },
      completedAt: { type: Date, default: null },
      lastCheckedAt: { type: Date, default: null },
      webhookDeliveryIds: {
        type: [String],
        default: [],
      },

      // Zero-based page index containing the signature fields.
      signaturePageIndex: { type: Number, default: null },
    },

    createdBy: {
      type: String,
      required: true,
    },

    deletedAt: { type: Date, default: null, index: true },
    deletedBy: { type: String, default: null },
    deletionReason: { type: String, default: null },
  },
  { timestamps: true },
);

contractSchema.index({ userId: 1, deletedAt: 1, createdAt: -1 });
contractSchema.index({ status: 1, deletedAt: 1, createdAt: -1 });
contractSchema.index({ "signing.envelopeId": 1 }, { sparse: true });

const Contract =
  mongoose.models.Contract || mongoose.model("Contract", contractSchema);

export default Contract;
