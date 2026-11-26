import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  Banknote,
  Calendar,
  CheckCircle2,
  Coins,
  DownloadCloud,
  ExternalLink,
  FileText,
  FolderPlus,
  Hash,
  Receipt as ReceiptIcon,
  ScanBarcode,
  Search,
  Ticket,
  TrendingUp,
  User,
  X,
} from "lucide-react";
import api from "../apis/apisPage";
import GlobalLoader from "../components/loader";

/* ─────────────── constants ─────────────── */

const METHOD_STYLES = {
  "M-Pesa": "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  "Tigo Pesa": "bg-blue-50 text-blue-700 ring-blue-600/20",
  "Airtel Money": "bg-red-50 text-red-700 ring-red-600/20",
  "Halopesa": "bg-violet-50 text-violet-700 ring-violet-600/20",
  "Bank Transfer": "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  "Cash": "bg-amber-50 text-amber-700 ring-amber-600/20",
  "Card": "bg-sky-50 text-sky-700 ring-sky-600/20",
};

const methodStyle = (m) =>
  METHOD_STYLES[m] || "bg-neutral-100 text-neutral-600 ring-neutral-500/20";

/* ─────────────── helpers ─────────────── */

const fmtMoney = (amount, currency = "TZS") => {
  const n = Number(amount) || 0;
  try {
    return new Intl.NumberFormat("en-TZ", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `${currency} ${n.toLocaleString()}`;
  }
};

const fmtDate = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const monthKey = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}`;
};

const currentMonthKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()}`;
};

/* ─────────────── page ─────────────── */

export default function ListReceiptsPage() {
  const navigate = useNavigate();

  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [downloadingId, setDownloadingId] = useState(null);

  /* ── fetch ── */
  const fetchReceipts = async () => {
    setLoading(true);
    try {
      const resp = await api.get("invoices/list/receipts/");
      const list = Array.isArray(resp.data) ? resp.data : resp.data?.results ?? [];
      setReceipts(list);
    } catch (error) {
      const payload = error?.response?.data;
      if (payload && typeof payload === "object") {
        const messages = [];
        Object.entries(payload).forEach(([key, value]) => {
          const list = Array.isArray(value) ? value : [value];
          list.forEach((msg) => {
            if (["detail", "message", "non_field_errors"].includes(key)) {
              messages.push(String(msg));
            } else {
              messages.push(`${key.replace(/_/g, " ")}: ${msg}`);
            }
          });
        });
        if (messages.length > 0) messages.forEach((m) => toast.error(m));
        else toast.error("Something went wrong. Please try again.");
      } else if (payload && typeof payload === "string") {
        toast.error(payload);
      } else {
        toast.error(error?.message || "Network error. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReceipts();
  }, []);

  /* ── filter + search ── */
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return receipts.filter((r) => {
      if (methodFilter !== "ALL" && r.payment_method !== methodFilter) return false;
      if (!q) return true;
      const hay = [
        r.receipt_code,
        r.invoice_code,
        r.customer_name,
        r.project_title,
        r.reference_number,
        r.payment_method,
        r.paid_on,
        r.receipt_bar_code,
        r.issued_by,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [receipts, methodFilter, query]);

  /* ── dynamic method filters ── */
  const methodFilters = useMemo(() => {
    const set = new Set(receipts.map((r) => r.payment_method).filter(Boolean));
    return [
      { key: "ALL", label: "All" },
      ...Array.from(set).map((m) => ({ key: m, label: m })),
    ];
  }, [receipts]);

  /* ── stats ── */
  const stats = useMemo(() => {
    const monthNow = currentMonthKey();
    const thisMonth = receipts.filter((r) => monthKey(r.paid_at) === monthNow);
    const totalAmount = receipts.reduce(
      (sum, r) => sum + Number(r.total_paid || 0),
      0
    );
    const thisMonthAmount = thisMonth.reduce(
      (sum, r) => sum + Number(r.total_paid || 0),
      0
    );
    return {
      count: receipts.length,
      totalAmount,
      thisMonthCount: thisMonth.length,
      thisMonthAmount,
    };
  }, [receipts]);

  /* ── download ── */
  const handleDownload = async (receipt) => {
    if (downloadingId) return;
    setDownloadingId(receipt.id);
    try {
      const res = await api.get(`invoices/generate/receipt/${receipt.id}/pdf/`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(
        new Blob([res.data], { type: "application/pdf" })
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = `receipt-${receipt.receipt_code || receipt.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Receipt downloaded.");
    } catch (error) {
      if (error?.response?.status === 404) {
        toast.info("PDF not available yet for this receipt.");
      } else {
        toast.error("Could not download receipt.");
      }
    } finally {
      setDownloadingId(null);
    }
  };

  /* ── view invoice ── */
  const handleViewInvoice = (receipt) => {
    if (receipt.view_invoice_id) {
      navigate(`/invoices/${receipt.view_invoice_id}`);
    } else {
      toast.info("Invoice link not available.");
    }
  };

  /* ── loading ── */
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <GlobalLoader />
      </div>
    );
  }

  /* ─────────────── render ─────────────── */

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 antialiased">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-10">
        {/* Back */}
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="group inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 transition hover:text-neutral-900"
        >
          <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-0.5" />
          Back
        </button>

        {/* Header */}
        <header className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
              <ReceiptIcon className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
                Receipts
              </h1>
              <p className="mt-1 text-sm text-neutral-500">
                Every confirmed payment gets an auto-generated receipt.
              </p>
            </div>
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search receipts…"
              className="w-full sm:w-72 rounded-xl border border-neutral-200 bg-white py-2.5 pl-9 pr-9 text-sm text-neutral-800 shadow-sm outline-none transition placeholder:text-neutral-400 focus:border-red-300 focus:ring-2 focus:ring-red-500/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </header>

        {/* Stats */}
        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total receipts"
            value={stats.count.toLocaleString()}
            icon={ReceiptIcon}
            tone="red"
          />
          <StatCard
            label="Total collected"
            value={fmtMoney(stats.totalAmount)}
            icon={Coins}
            tone="emerald"
          />
          <StatCard
            label="This month"
            value={stats.thisMonthCount.toLocaleString()}
            icon={TrendingUp}
            tone="blue"
          />
          <StatCard
            label="Collected this month"
            value={fmtMoney(stats.thisMonthAmount)}
            icon={Banknote}
            tone="amber"
          />
        </section>

        {/* Filter tabs */}
        {receipts.length > 0 && methodFilters.length > 1 && (
          <div className="mt-6 flex flex-wrap items-center gap-1 rounded-xl border border-neutral-200 bg-white p-1 text-xs font-medium shadow-sm">
            {methodFilters.map((f) => {
              const active = methodFilter === f.key;
              const count =
                f.key === "ALL"
                  ? receipts.length
                  : receipts.filter((r) => r.payment_method === f.key).length;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setMethodFilter(f.key)}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    active
                      ? "bg-red-50 text-red-700"
                      : "text-neutral-500 hover:bg-neutral-50 hover:text-neutral-800"
                  }`}
                >
                  {f.label}
                  <span
                    className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      active
                        ? "bg-red-600 text-white"
                        : "bg-neutral-100 text-neutral-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Body */}
        <section className="mt-6 space-y-4">
          {receipts.length === 0 ? (
            <EmptyState />
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-200 bg-white px-6 py-14 text-center">
              <Search className="mx-auto h-8 w-8 text-neutral-400" />
              <p className="mt-3 text-sm font-semibold text-neutral-700">
                No matches for "{query || methodFilter}"
              </p>
              <p className="mt-0.5 text-xs text-neutral-500">
                Try a different code, customer, reference, or payment method.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setMethodFilter("ALL");
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700"
              >
                Clear filters
              </button>
            </div>
          ) : (
            filtered.map((receipt) => (
              <ReceiptCard
                key={receipt.id}
                receipt={receipt}
                downloading={downloadingId === receipt.id}
                anyDownloading={Boolean(downloadingId)}
                onDownload={() => handleDownload(receipt)}
                onViewInvoice={() => handleViewInvoice(receipt)}
              />
            ))
          )}
        </section>
      </div>
    </div>
  );
}

/* ─────────────── StatCard ─────────────── */

function StatCard({ label, value, icon: Icon, tone = "red" }) {
  const toneStyles = {
    red: "bg-red-50 text-red-600 ring-red-600/10",
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-600/10",
    amber: "bg-amber-50 text-amber-600 ring-amber-600/10",
    blue: "bg-blue-50 text-blue-600 ring-blue-600/10",
    neutral: "bg-neutral-100 text-neutral-500 ring-neutral-500/10",
  };
  return (
    <article className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm transition hover:border-neutral-300 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
            {label}
          </p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight tabular-nums text-neutral-900">
            {value}
          </p>
        </div>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${toneStyles[tone]}`}
        >
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </article>
  );
}

/* ─────────────── ReceiptCard ─────────────── */

function ReceiptCard({ receipt, downloading, anyDownloading, onDownload, onViewInvoice }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:border-neutral-300 hover:shadow-md">
      {/* ── HEADER ── */}
      <div className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {receipt.company_logo ? (
            <img
              src={receipt.company_logo}
              alt="Company logo"
              className="h-11 w-11 shrink-0 rounded-xl border border-neutral-200 bg-white object-contain p-1"
            />
          ) : (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
              <ReceiptIcon className="h-5 w-5" />
            </span>
          )}

          <div className="min-w-0 flex-1">
            {/* Row 1: receipt code + badges */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onViewInvoice}
                className="group inline-flex items-center gap-1.5 text-base font-bold tracking-tight text-neutral-900 hover:text-red-600"
              >
                <ReceiptIcon className="h-4 w-4 text-neutral-400 group-hover:text-red-500" />
                {receipt.receipt_code || `RCPT-${receipt.id?.slice(0, 8)}`}
              </button>

              {receipt.invoice_code && (
                <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-600 ring-1 ring-inset ring-neutral-500/20">
                  <FileText className="h-3 w-3" />
                  {receipt.invoice_code}
                </span>
              )}

              {receipt.payment_method && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ${methodStyle(
                    receipt.payment_method
                  )}`}
                >
                  <Banknote className="h-3 w-3" />
                  {receipt.payment_method}
                </span>
              )}
            </div>

            {/* Row 2: customer → project */}
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-neutral-500">
              <span className="inline-flex items-center gap-1 font-medium text-neutral-800">
                <User className="h-3.5 w-3.5" />
                {receipt.customer_name || "—"}
              </span>
              {receipt.project_title && (
                <>
                  <span className="text-neutral-300">→</span>
                  <span className="inline-flex items-center gap-1 font-medium text-neutral-800">
                    <FolderPlus className="h-3.5 w-3.5" />
                    {receipt.project_title}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Amount block */}
        <div className="shrink-0 text-right">
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
            Total paid
          </p>
          <p className="mt-1 text-xl font-bold tracking-tight tabular-nums text-neutral-900">
            {fmtMoney(receipt.total_paid, receipt.currency)}
          </p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-neutral-500">
            <Calendar className="h-3 w-3" />
            {fmtDate(receipt.paid_at)}
          </p>
        </div>
      </div>

      {/* ── MONEY STRIP ── */}
      <div className="border-t border-neutral-100 bg-neutral-50/40 px-5 py-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MoneyCell label="Currency" value={receipt.currency || "—"} />
          <MoneyCell label="Payment method" value={receipt.payment_method || "—"} />
          <MoneyCell label="Reference no." value={receipt.reference_number || "—"} />
          <MoneyCell label="Bar code" value={receipt.receipt_bar_code || "—"} />
        </div>
      </div>

      {/* ── FOOTER ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 px-5 py-3">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-neutral-500">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
            Issued by{" "}
            <span className="font-semibold text-neutral-700">
              {receipt.issued_by || "—"}
            </span>
          </span>
          <span className="text-neutral-300">·</span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            Created {fmtDate(receipt.created_at)}
          </span>
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDownload}
            disabled={downloading || anyDownloading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:border-red-300 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {downloading ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-neutral-300 border-t-red-600" />
            ) : (
              <DownloadCloud className="h-3.5 w-3.5" />
            )}
            {downloading ? "Downloading…" : "Download"}
          </button>

          {receipt.view_invoice_id && (
            <button
              type="button"
              onClick={onViewInvoice}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700"
            >
              View invoice
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/* ─────────────── small building blocks ─────────────── */

function MoneyCell({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
        {label}
      </p>
      <p className="mt-0.5 truncate text-sm font-bold tabular-nums text-neutral-900">
        {value}
      </p>
    </div>
  );
}


/* ─────────────── EmptyState ─────────────── */

function EmptyState() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-neutral-200 bg-white p-10 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
        <ReceiptIcon className="h-6 w-6" />
      </div>
      <h2 className="mt-5 text-lg font-bold text-neutral-900">No receipts yet</h2>
      <p className="mt-1.5 text-sm text-neutral-500">
        Record a payment and its receipt will appear here automatically.
      </p>
    </div>
  );
}