
"use client";

import { useCallback, useEffect, useState } from "react";

type ContractItem = {
  id: string;
  contractNumber: string;
  projectTitle: string;
  amount: number;
  currency: string;
  completedAt: string | null;
  fileName: string | null;
  createdAt: string;
};

export default function Contracts() {
  const [contracts, setContracts] = useState<ContractItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const loadContracts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/contracts", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load contracts.");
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
        const response = await fetch("/api/contracts", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load contracts.");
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

  const handleDownload = async (contractId: string) => {
    try {
      setDownloadingId(contractId);
      setError("");

      const response = await fetch(
        `/api/contracts/${contractId}/download`,
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const data = await response.json();

      if (!response.ok || !data.downloadUrl) {
        throw new Error(data.error || "Unable to download contract.");
      }

      window.location.assign(data.downloadUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to download contract.",
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return "Not available";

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

  return (
    <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">
            My Contracts
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            View and download your completed, signed contracts.
          </p>
        </div>

        <button
          type="button"
          onClick={loadContracts}
          disabled={loading}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-900 bg-red-950/30 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-6 text-center text-sm text-slate-400">
          Loading your contracts...
        </p>
      ) : contracts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-700 bg-slate-950/70 px-4 py-8 text-center">
          <p className="font-medium text-slate-200">
            No signed contracts yet
          </p>

          <p className="mt-1 text-sm text-slate-400">
            Your completed contracts will appear here once both parties have
            signed them.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {contracts.map((contract) => (
            <div
              key={contract.id}
              className="flex flex-col justify-between gap-4 rounded-lg border border-slate-800 bg-slate-950/70 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <h3 className="truncate font-medium text-white">
                  {contract.projectTitle}
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  {contract.contractNumber}
                </p>

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-400">
                  <span>
                    {formatAmount(contract.amount, contract.currency)}
                  </span>

                  <span>
                    Signed: {formatDate(contract.completedAt)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDownload(contract.id)}
                disabled={downloadingId === contract.id}
                className="shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {downloadingId === contract.id
                  ? "Preparing..."
                  : "Download PDF"}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
