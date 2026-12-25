"use client";

import { useCallback, useEffect, useState } from "react";

type ContractStatus =
  | "draft"
  | "generated"
  | "sent_for_signing"
  | "client_signed"
  | "fully_signed"
  | "declined"
  | "expired"
  | "cancelled";

type ContractItem = {
  id: string;
  contractNumber: string;
  userId: string;
  customer: {
    name: string;
    email: string;
    address?: string;
  };
  project: {
    title: string;
    description: string;
  };
  terms: {
    amount: number;
    currency: string;
  };
  status: ContractStatus;
  pdf?: {
    original?: { fileName?: string } | null;
    finalSigned?: { fileName?: string } | null;
    auditTrail?: { fileName?: string } | null;
  };
  signing?: {
    providerStatus?: string | null;
    sentAt?: string | null;
    completedAt?: string | null;
  };
  createdAt: string;
};

type ContractForm = {
  userId: string;
  customerName: string;
  customerEmail: string;
  customerAddress: string;
  projectTitle: string;
  description: string;
  deliverables: string;
  exclusions: string;
  amount: string;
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

const initialForm: ContractForm = {
  userId: "",
  customerName: "",
  customerEmail: "",
  customerAddress: "",
  projectTitle: "",
  description: "",
  deliverables: "",
  exclusions: "",
  amount: "",
  currency: "USD",
  paymentTerms: "",
  timeline: "",
  revisions: "",
  intellectualProperty: "",
  support: "",
  termination: "",
  refundPolicy: "",
  additionalTerms: "",
};

const inputClass =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500";

const labelClass = "mb-1.5 block text-sm font-medium text-slate-300";

const statusStyles: Record<ContractStatus, string> = {
  draft: "bg-slate-800 text-slate-300",
  generated: "bg-blue-950 text-blue-300",
  sent_for_signing: "bg-amber-950 text-amber-300",
  client_signed: "bg-purple-950 text-purple-300",
  fully_signed: "bg-green-950 text-green-300",
  declined: "bg-red-950 text-red-300",
  expired: "bg-orange-950 text-orange-300",
  cancelled: "bg-slate-800 text-slate-400",
};

const statusLabels: Record<ContractStatus, string> = {
  draft: "Draft",
  generated: "Generated",
  sent_for_signing: "Sent for signing",
  client_signed: "Client signed",
  fully_signed: "Fully signed",
  declined: "Declined",
  expired: "Expired",
  cancelled: "Cancelled",
};

export default function AdminContracts() {
  const [contracts, setContracts] = useState<ContractItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ContractForm>(initialForm);

  const loadContracts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/contracts", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Unable to load contracts.");
      }

      setContracts(data.contracts ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load contracts.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchContracts = async () => {
      try {
        const response = await fetch("/api/admin/contracts", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.ok) {
          throw new Error(data.message || "Unable to load contracts.");
        }

        if (!cancelled) {
          setContracts(data.contracts ?? []);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load contracts.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchContracts();

    return () => {
      cancelled = true;
    };
  }, []);

  const updateField = (field: keyof ContractForm, value: string) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const payload = {
        userId: form.userId.trim(),
        customer: {
          name: form.customerName.trim(),
          email: form.customerEmail.trim(),
          address: form.customerAddress.trim(),
        },
        project: {
          title: form.projectTitle.trim(),
          description: form.description.trim(),
          deliverables: form.deliverables
            .split("\n")
            .map((item) => item.trim())
            .filter(Boolean),
          exclusions: form.exclusions
            .split("\n")
            .map((item) => item.trim())
            .filter(Boolean),
        },
        terms: {
          amount: Number(form.amount),
          currency: form.currency,
          paymentTerms: form.paymentTerms.trim(),
          timeline: form.timeline.trim(),
          revisions: form.revisions.trim(),
          intellectualProperty: form.intellectualProperty.trim(),
          support: form.support.trim(),
          termination: form.termination.trim(),
          refundPolicy: form.refundPolicy.trim(),
          additionalTerms: form.additionalTerms.trim(),
        },
      };

      if (!Number.isFinite(payload.terms.amount) || payload.terms.amount < 0) {
        throw new Error("Please enter a valid contract amount.");
      }

      const response = await fetch("/api/admin/contracts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Unable to create contract.");
      }

      setForm(initialForm);
      setShowForm(false);
      setSuccess(
        `Contract ${data.contract.contractNumber} created successfully.`,
      );

      await loadContracts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create contract.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = async (
    contractId: string,
    type: "original" | "final" | "audit",
  ) => {
    try {
      setActionId(contractId);
      setError("");
      setSuccess("");

      const response = await fetch(
        `/api/admin/contracts/${contractId}/download?type=${type}`,
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const data = await response.json();

      if (!response.ok || !data.downloadUrl) {
        throw new Error(data.error || "Unable to prepare PDF download.");
      }

      window.open(data.downloadUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to download PDF.");
    } finally {
      setActionId(null);
    }
  };

  const handleSend = async (contractId: string) => {
    if (
      !window.confirm(
        "Send this contract to the customer for digital signing? The signing invitation will be sent through Codevibe.",
      )
    ) {
      return;
    }

    try {
      setActionId(contractId);
      setError("");
      setSuccess("");

      const response = await fetch(`/api/admin/contracts/${contractId}/send`, {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to send contract.");
      }

      setSuccess("Contract sent for digital signing successfully.");
      await loadContracts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send contract.");
    } finally {
      setActionId(null);
    }
  };

  const handleRefreshStatus = async (contractId: string) => {
    try {
      setActionId(contractId);
      setError("");
      setSuccess("");

      const response = await fetch(
        `/api/admin/contracts/${contractId}/status`,
        {
          method: "POST",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to refresh signing status.");
      }

      setSuccess(data.message || "Signing status refreshed successfully.");
      await loadContracts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to refresh signing status.",
      );
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (contractId: string) => {
    const reason = window.prompt(
      "Enter the reason for soft-deleting this contract:",
    );

    if (reason === null) return;

    if (!reason.trim()) {
      setError("A deletion reason is required.");
      return;
    }

    if (
      !window.confirm(
        "Are you sure you want to soft-delete this contract? Its records and PDFs will be retained.",
      )
    ) {
      return;
    }

    try {
      setActionId(contractId);
      setError("");
      setSuccess("");

      const response = await fetch(`/api/admin/contracts/${contractId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reason: reason.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to delete contract.");
      }

      setSuccess("Contract soft-deleted successfully.");
      await loadContracts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete contract.",
      );
    } finally {
      setActionId(null);
    }
  };

  const formatDate = (date?: string | null) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatAmount = (amount: number, currency: string) => {
    try {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${currency} ${amount}`;
    }
  };

  const counts = contracts.reduce(
    (result, contract) => {
      result[contract.status] = (result[contract.status] || 0) + 1;
      return result;
    },
    {} as Partial<Record<ContractStatus, number>>,
  );

  return (
    <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-6 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Contract Management</h2>
          <p className="mt-1 text-sm text-slate-400">
            Create contracts, manage signatures, and access signed documents.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadContracts}
            disabled={loading}
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowForm((current) => !current);
              setError("");
              setSuccess("");
            }}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            {showForm ? "Close Form" : "+ Create Contract"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-5 rounded-lg border border-red-900 bg-red-950/30 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="mt-5 rounded-lg border border-green-900 bg-green-950/30 px-4 py-3 text-sm text-green-300">
          {success}
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(
          [
            ["Total", contracts.length],
            ["Generated", counts.generated || 0],
            [
              "Awaiting signatures",
              (counts.sent_for_signing || 0) + (counts.client_signed || 0),
            ],
            ["Fully signed", counts.fully_signed || 0],
          ] as [string, number][]
        ).map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-slate-800 bg-slate-950 p-4"
          >
            <p className="text-xs text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mt-6 space-y-6 rounded-xl border border-slate-700 bg-slate-950 p-5"
        >
          <div>
            <h3 className="text-lg font-semibold">Create New Contract</h3>
            <p className="mt-1 text-sm text-slate-400">
              Complete the customer, project, and agreement details.
            </p>
          </div>

          <div>
            <h4 className="mb-3 font-semibold text-blue-400">
              Customer Information
            </h4>

            <div className="grid gap-4 md:grid-cols-2">
              <label>
                <span className={labelClass}>
                  Customer Better Auth User ID *
                </span>
                <input
                  required
                  value={form.userId}
                  onChange={(e) => updateField("userId", e.target.value)}
                  className={inputClass}
                  placeholder="Customer account user ID"
                />
              </label>

              <label>
                <span className={labelClass}>Customer Full Name *</span>
                <input
                  required
                  value={form.customerName}
                  onChange={(e) => updateField("customerName", e.target.value)}
                  className={inputClass}
                  placeholder="Full name"
                />
              </label>

              <label>
                <span className={labelClass}>Customer Email *</span>
                <input
                  required
                  type="email"
                  value={form.customerEmail}
                  onChange={(e) => updateField("customerEmail", e.target.value)}
                  className={inputClass}
                  placeholder="customer@example.com"
                />
              </label>

              <label>
                <span className={labelClass}>Customer Address</span>
                <input
                  value={form.customerAddress}
                  onChange={(e) =>
                    updateField("customerAddress", e.target.value)
                  }
                  className={inputClass}
                  placeholder="Customer address"
                />
              </label>
            </div>
          </div>

          <div>
            <h4 className="mb-3 font-semibold text-blue-400">
              Project Information
            </h4>

            <div className="space-y-4">
              <label>
                <span className={labelClass}>Project Title *</span>
                <input
                  required
                  value={form.projectTitle}
                  onChange={(e) => updateField("projectTitle", e.target.value)}
                  className={inputClass}
                  placeholder="Project name"
                />
              </label>

              <label>
                <span className={labelClass}>Project Description *</span>
                <textarea
                  required
                  rows={4}
                  value={form.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  className={inputClass}
                  placeholder="Describe the agreed project scope..."
                />
              </label>

              <div className="grid gap-4 md:grid-cols-2">
                <label>
                  <span className={labelClass}>
                    Deliverables (one per line)
                  </span>
                  <textarea
                    rows={4}
                    value={form.deliverables}
                    onChange={(e) =>
                      updateField("deliverables", e.target.value)
                    }
                    className={inputClass}
                    placeholder={
                      "Website frontend\nAdmin dashboard\nSource code"
                    }
                  />
                </label>

                <label>
                  <span className={labelClass}>Exclusions (one per line)</span>
                  <textarea
                    rows={4}
                    value={form.exclusions}
                    onChange={(e) => updateField("exclusions", e.target.value)}
                    className={inputClass}
                    placeholder={"Third-party hosting fees\nExternal API fees"}
                  />
                </label>
              </div>
            </div>
          </div>

          <div>
            <h4 className="mb-3 font-semibold text-blue-400">
              Financial and Delivery Terms
            </h4>

            <div className="grid gap-4 md:grid-cols-2">
              <label>
                <span className={labelClass}>Amount *</span>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => updateField("amount", e.target.value)}
                  className={inputClass}
                  placeholder="0.00"
                />
              </label>

              <label>
                <span className={labelClass}>Currency *</span>
                <select
                  required
                  value={form.currency}
                  onChange={(e) => updateField("currency", e.target.value)}
                  className={inputClass}
                >
                  <option value="USDT-S">₮ USDT(SOLANA)</option>
                  <option value="USDT-B">₮ USDT(BEP-20)</option>
                  <option value="USDT-p">₮ USDT(POLYGON)</option>
                  {/* <option value="USDT-BE">₮ USDT(BASE)</option> */}
                  <option value="USDC-S">💲 USDC(SOLANA)</option>
                  <option value="USDC-B">💲 USDC(BEP-20)</option>
                  <option value="USDC-P">💲 USDC(POLYGON)</option>
                  {/* <option value="USDC-E">💲 USDC(ERC-20)</option> */}
                  {/* <option value="ETH">💎 Ethereum(ETH)</option>
                  <option value="SOL">Ξ Solana(SOL)</option> */}
                </select>
              </label>

              <label>
                <span className={labelClass}>Payment Terms *</span>
                <textarea
                  required
                  rows={3}
                  value={form.paymentTerms}
                  onChange={(e) => updateField("paymentTerms", e.target.value)}
                  className={inputClass}
                  placeholder="Describe payment milestones and due dates..."
                />
              </label>

              <label>
                <span className={labelClass}>Project Timeline *</span>
                <textarea
                  required
                  rows={3}
                  value={form.timeline}
                  onChange={(e) => updateField("timeline", e.target.value)}
                  className={inputClass}
                  placeholder="Estimated delivery timeline..."
                />
              </label>

              <label>
                <span className={labelClass}>Revisions</span>
                <textarea
                  rows={3}
                  value={form.revisions}
                  onChange={(e) => updateField("revisions", e.target.value)}
                  className={inputClass}
                  placeholder="Revision policy..."
                />
              </label>

              <label>
                <span className={labelClass}>Support</span>
                <textarea
                  rows={3}
                  value={form.support}
                  onChange={(e) => updateField("support", e.target.value)}
                  className={inputClass}
                  placeholder="Post-delivery support terms..."
                />
              </label>
            </div>
          </div>

          <div>
            <h4 className="mb-3 font-semibold text-blue-400">Legal Terms</h4>

            <div className="space-y-4">
              <label>
                <span className={labelClass}>Intellectual Property</span>
                <textarea
                  rows={3}
                  value={form.intellectualProperty}
                  onChange={(e) =>
                    updateField("intellectualProperty", e.target.value)
                  }
                  className={inputClass}
                  placeholder="Ownership and intellectual property terms..."
                />
              </label>

              <label>
                <span className={labelClass}>Termination</span>
                <textarea
                  rows={3}
                  value={form.termination}
                  onChange={(e) => updateField("termination", e.target.value)}
                  className={inputClass}
                  placeholder="Contract termination conditions..."
                />
              </label>

              <label>
                <span className={labelClass}>Refund Policy</span>
                <textarea
                  rows={3}
                  value={form.refundPolicy}
                  onChange={(e) => updateField("refundPolicy", e.target.value)}
                  className={inputClass}
                  placeholder="Refund and cancellation terms..."
                />
              </label>

              <label>
                <span className={labelClass}>Additional Terms</span>
                <textarea
                  rows={4}
                  value={form.additionalTerms}
                  onChange={(e) =>
                    updateField("additionalTerms", e.target.value)
                  }
                  className={inputClass}
                  placeholder="Any additional agreement terms..."
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-800 pt-5">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-700 px-5 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Generating Contract..." : "Create Contract"}
            </button>
          </div>
        </form>
      )}

      <div className="mt-8">
        <h3 className="mb-4 text-lg font-semibold">All Contracts</h3>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-400">
            Loading contracts...
          </p>
        ) : contracts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950 p-8 text-center">
            <p className="font-medium text-slate-300">
              No contracts created yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Create your first contract using the button above.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {contracts.map((contract) => {
              const busy = actionId === contract.id;

              return (
                <article
                  key={contract.id}
                  className="rounded-xl border border-slate-800 bg-slate-950 p-5"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <h4 className="font-semibold text-white">
                          {contract.project?.title || "Untitled project"}
                        </h4>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            statusStyles[contract.status] ||
                            "bg-slate-800 text-slate-300"
                          }`}
                        >
                          {statusLabels[contract.status] || contract.status}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-slate-500">
                        {contract.contractNumber}
                      </p>

                      <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                        <div>
                          <p className="text-xs text-slate-500">Customer</p>
                          <p className="mt-1 text-slate-200">
                            {contract.customer?.name}
                          </p>
                          <p className="text-slate-400">
                            {contract.customer?.email}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">
                            Contract Value
                          </p>
                          <p className="mt-1 text-slate-200">
                            {formatAmount(
                              contract.terms?.amount ?? 0,
                              contract.terms?.currency ?? "USD",
                            )}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Created: {formatDate(contract.createdAt)}
                          </p>
                        </div>
                      </div>

                      {contract.signing?.providerStatus && (
                        <p className="mt-3 text-xs text-slate-500">
                          Codevibe status:{" "}
                          <span className="text-slate-300">
                            {contract.signing.providerStatus}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 lg:max-w-sm lg:justify-end">
                      {contract.pdf?.original && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleDownload(contract.id, "original")
                          }
                          className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                        >
                          Original PDF
                        </button>
                      )}

                      {contract.pdf?.finalSigned && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDownload(contract.id, "final")}
                          className="rounded-lg border border-green-800 px-3 py-2 text-xs font-medium text-green-300 hover:bg-green-950 disabled:opacity-50"
                        >
                          Signed PDF
                        </button>
                      )}

                      {contract.pdf?.auditTrail && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDownload(contract.id, "audit")}
                          className="rounded-lg border border-purple-800 px-3 py-2 text-xs font-medium text-purple-300 hover:bg-purple-950 disabled:opacity-50"
                        >
                          Audit Trail
                        </button>
                      )}

                      {contract.status === "generated" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleSend(contract.id)}
                          className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          Send for Signing
                        </button>
                      )}

                      {["sent_for_signing", "client_signed"].includes(
                        contract.status,
                      ) && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRefreshStatus(contract.id)}
                          className="rounded-lg border border-amber-800 px-3 py-2 text-xs font-medium text-amber-300 hover:bg-amber-950 disabled:opacity-50"
                        >
                          Refresh Status
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDelete(contract.id)}
                        className="rounded-lg border border-red-900 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-950 disabled:opacity-50"
                      >
                        Soft Delete
                      </button>
                    </div>
                  </div>

                  {busy && (
                    <p className="mt-3 text-xs text-blue-400">
                      Processing request...
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
