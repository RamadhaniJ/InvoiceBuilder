import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  DownloadCloud,
  FileText,
  FolderPlus,
  Hash,
  Plus,
  Receipt,
  Search,
  User,
  X,
} from "lucide-react";
import api from "../apis/apisPage";
import GlobalLoader from "../components/loader";

/* ─────────── constants ─────────── */

const STATUS_STYLES = {
  DRAFT: "bg-neutral-100 text-neutral-600 ring-neutral-500/20",
  SENT: "bg-blue-50 text-blue-700 ring-blue-600/20",
  PARTIALLY_PAID: "bg-amber-50 text-amber-700 ring-amber-600/20",
  PAID: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  OVERDUE: "bg-red-50 text-red-700 ring-red-600/20",
  CANCELLED: "bg-neutral-100 text-neutral-500 ring-neutral-400/20",
};

const STATUS_LABELS = {
  DRAFT: "Draft",
  SENT: "Sent",
  PARTIALLY_PAID: "Partially paid",
  PAID: "Paid",
  OVERDUE: "Overdue",
  CANCELLED: "Cancelled",
};

const TYPE_STYLES = {
  PROFORMA_INVOICE: "bg-amber-50 text-amber-700 ring-amber-600/20",
  FULL_INVOICE: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};

const TYPE_LABELS = {
  PROFORMA_INVOICE: "Proforma",
  FULL_INVOICE: "Full",
};

const FILTERS = [
  { key: "ALL", label: "All" },
  { key: "DRAFT", label: "Draft" },
  { key: "SENT", label: "Sent" },
  { key: "PARTIALLY_PAID", label: "Partially paid" },
  { key: "PAID", label: "Paid" },
  { key: "OVERDUE", label: "Overdue" },
];

/* ─────────── helpers ─────────── */

const fmtMoney = (amount, currency = "") => {
  const n = Number(amount);
  if (amount === null || amount === undefined || amount === "")
    return "—";
  if (Number.isNaN(n)) return `${currency} ${amount}`.trim();
  const formatted = Number.isInteger(n)
    ? n.toLocaleString()
    : n.toLocaleString(undefined, { minimumFractionDigits: 2 });
  return `${currency} ${formatted}`.trim();
};

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";

const isOverdue = (inv) => {
  if (!inv.project_due_date) return false;
  if (["PAID", "CANCELLED"].includes(inv.status)) return false;
  return new Date(inv.project_due_date) < new Date(new Date().toDateString());
};

const daysOverdue = (inv) => {
  if (!inv.project_due_date) return 0;
  const diff =
    new Date(new Date().toDateString()) - new Date(inv.project_due_date);
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
};

const paidPct = (paid, total) => {
  const t = Number(total);
  const p = Number(paid);
  if (!t || t <= 0) return 0;
  return Math.min(100, Math.max(0, (p / t) * 100));
};

/* ─────────── page ─────────── */

export default function MainListInvoicesPage() {
  const navigate = useNavigate();

  const [invoices, setInvoices] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [downloadingId, setDownloadingId] = useState(null);
  const [expandedItems, setExpandedItems] = useState(new Set());

  /* ── fetch ── */
  useEffect(() => {
    (async () => {
      setIsFetching(true);
      try {
        const { data } = await api.get("invoices/list/invoices/");
        const list = Array.isArray(data) ? data : data?.results ?? [];
        setInvoices(list);
      } catch (err) {
        toast.error(
          err?.response?.data?.detail || "Could not load invoices."
        );
      } finally {
        setIsFetching(false);
      }
    })();
  }, []);

  /* ── filter + search ── */
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (filter !== "ALL" && inv.status !== filter) return false;
      if (!q) return true;
      return [
        inv.invoice_code,
        inv.customer_name,
        inv.company_name,
        inv.project_name,
        inv.project_code,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [invoices, filter, query]);

  /* ── summary stats ── */
  const stats = useMemo(() => {
    const totalBilled = invoices.reduce(
      (s, inv) => s + Number(inv.total_amount || 0),
      0
    );
    const totalPaid = invoices.reduce(
      (s, inv) => s + Number(inv.actual_paid || 0),
      0
    );
    const outstanding = invoices.reduce(
      (s, inv) =>
        s +
        (["CANCELLED"].includes(inv.status) ? 0 : Number(inv.balance || 0)),
      0
    );
    return { totalBilled, totalPaid, outstanding, count: invoices.length };
  }, [invoices]);

  /* ── toggles ── */
  const toggleItems = (id) =>
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  /* ── download ── */
  const handleDownloadInvoice = async (inv) => {
    setDownloadingId(inv.id);
    try {
      const resp = await api.get(`invoices/generate/invoice/${inv.id}/pdf`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([resp.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${inv.invoice_code || "invoice"}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Invoice downloaded.");
    }  catch (err) {
      const status = err?.response?.status;
      if      (status === 404)      toast.error("Invoice haipo au hauna ruhusa.");
      else if (status === 403) toast.error("Hauna ruhusa kupakua invoice hii.");
      else if (status === 500) toast.error("Hitilafu ya server. Jaribu tena.");
      else                     toast.error("Imeshindwa kupakua PDF.");
    }
     finally {
      setDownloadingId(null);
    }
  };

  /* ── loading ── */
  if (isFetching) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <GlobalLoader />
      </div>
    );
  }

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
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
              Invoices
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              Every invoice you've issued, with live payment status.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                <Search className="h-4 w-4" />
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search invoices…"
                className="w-64 rounded-xl border border-neutral-200 bg-white py-2.5 pl-9 pr-9 text-sm text-neutral-800 shadow-sm outline-none transition placeholder:text-neutral-400 focus:border-red-300 focus:ring-2 focus:ring-red-500/20"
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

            <button
              type="button"
              onClick={() => navigate("/invoices/create")}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
            >
              <Plus className="h-4 w-4" />
              New invoice
            </button>
          </div>
        </header>

        {/* Stats */}
        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total invoices"
            value={stats.count.toLocaleString()}
            icon={Receipt}
          />
          <StatCard
            label="Total billed"
            value={fmtMoney(stats.totalBilled)}
            icon={Coins}
          />
          <StatCard
            label="Paid"
            value={fmtMoney(stats.totalPaid)}
            icon={CheckCircle2}
            tone="emerald"
          />
          <StatCard
            label="Outstanding"
            value={fmtMoney(stats.outstanding)}
            icon={Clock}
            tone={stats.outstanding > 0 ? "amber" : "neutral"}
          />
        </section>

        {/* Filter tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-1 rounded-xl border border-neutral-200 bg-white p-1 text-xs font-medium shadow-sm">
          {FILTERS.map((f) => {
            const active = filter === f.key;
            const count =
              f.key === "ALL"
                ? invoices.length
                : invoices.filter((i) => i.status === f.key).length;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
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

        {/* Body */}
        <section className="mt-6 space-y-5">
          {invoices.length === 0 ? (
            <EmptyState
              title="No invoices yet"
              message="Create your first invoice to start billing clients."
              cta="Create invoice"
              onCta={() => navigate("/invoices/create")}
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              title={`No invoices match${query ? ` “${query}”` : ""}`}
              message="Try a different search or filter."
              cta="Clear filters"
              onCta={() => {
                setQuery("");
                setFilter("ALL");
              }}
            />
          ) : (
            filtered.map((inv) => (
              <InvoiceCard
                key={inv.id}
                inv={inv}
                expanded={expandedItems.has(inv.id)}
                onToggleItems={() => toggleItems(inv.id)}
                downloading={downloadingId === inv.id}
                onDownload={() => handleDownloadInvoice(inv)}
                onOpen={() => navigate(`/invoices/${inv.id}`)}
              />
            ))
          )}
        </section>
      </div>
    </div>
  );
}

/* ─────────── StatCard ─────────── */

function StatCard({ label, value, icon: Icon, tone = "red" }) {
  const toneStyles = {
    red: "bg-red-50 text-red-600 ring-red-600/10",
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-600/10",
    amber: "bg-amber-50 text-amber-600 ring-amber-600/10",
    neutral: "bg-neutral-100 text-neutral-500 ring-neutral-500/10",
  };
  return (
    <article className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm transition hover:border-neutral-300 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-neutral-900">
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

/* ─────────── InvoiceCard ─────────── */

function InvoiceCard({ inv, expanded, onToggleItems, downloading, onDownload, onOpen }) {
  const items = inv.invoices_items || [];
  const visibleItems = expanded ? items : items.slice(0, 3);
  const hiddenCount = items.length - visibleItems.length;

  const statusStyle =
    STATUS_STYLES[inv.status] || "bg-neutral-100 text-neutral-600 ring-neutral-500/20";
  const statusLabel = STATUS_LABELS[inv.status] || inv.status;

  const typeStyle =
    TYPE_STYLES[inv.invoice_type] || "bg-neutral-100 text-neutral-600 ring-neutral-500/20";
  const typeLabel = TYPE_LABELS[inv.invoice_type] || inv.invoice_type;

  const paid = Number(inv.actual_paid || 0);
  const total = Number(inv.total_amount || 0);
  const balance = Number(inv.balance || 0);
  const pct = paidPct(paid, total);

  const overdue = isOverdue(inv);
  const days = daysOverdue(inv);

  const declared = Number(inv.paid_amount || 0);
  const showDeclared = declared > 0 && declared !== paid;

  const currency = inv.currency || inv.project_currency || "";

  return (
    <article className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:border-neutral-300 hover:shadow-md">
      {/* ── HEADER ── */}
      <div className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpen}
              className="group inline-flex items-center gap-1.5 text-base font-bold tracking-tight text-neutral-900 hover:text-red-600"
            >
              <Receipt className="h-4 w-4 text-neutral-400 group-hover:text-red-500" />
              {inv.invoice_code || `INV-${inv.id}`}
            </button>

            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ${typeStyle}`}
            >
              {typeLabel}
            </span>

            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ${statusStyle}`}
            >
              {statusLabel}
            </span>

            {overdue && (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-700 ring-1 ring-inset ring-red-600/20">
                <AlertCircle className="h-3 w-3" />
                {days}d overdue
              </span>
            )}
          </div>

          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-neutral-500">
            <span className="inline-flex items-center gap-1 font-medium text-neutral-800">
              <User className="h-3.5 w-3.5" />
              {inv.customer_name || "—"}
            </span>
            {inv.company_name && (
              <>
                <span className="text-neutral-300">→</span>
                <span className="inline-flex items-center gap-1 font-medium text-neutral-800">
                  <Building2 className="h-3.5 w-3.5" />
                  {inv.company_name}
                </span>
              </>
            )}
          </p>

          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500">
            {inv.project_name && (
              <span className="inline-flex items-center gap-1 font-medium text-neutral-700">
                <FolderPlus className="h-3 w-3" />
                {inv.project_name}
              </span>
            )}
            {inv.project_code && (
              <>
                <span className="text-neutral-300">·</span>
                <span className="inline-flex items-center gap-1">
                  <Hash className="h-3 w-3" />
                  {inv.project_code}
                </span>
              </>
            )}
            {inv.project_start_date && inv.project_due_date && (
              <>
                <span className="text-neutral-300">·</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {fmtDate(inv.project_start_date)} → {fmtDate(inv.project_due_date)}
                </span>
              </>
            )}
            {inv.project_cost && (
              <>
                <span className="text-neutral-300">·</span>
                <span>
                  Project cost{" "}
                  <span className="font-semibold text-neutral-800">
                    {fmtMoney(inv.project_cost, inv.project_currency)}
                  </span>
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onDownload}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:border-red-300 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {downloading ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-neutral-300 border-t-red-600" />
            ) : (
              <DownloadCloud className="h-3.5 w-3.5" />
            )}
            {downloading ? "Downloading…" : "Download"}
          </button>
        </div>
      </div>

      {/* ── LINE ITEMS ── */}
      {items.length > 0 && (
        <div className="border-t border-neutral-100 bg-neutral-50/40 px-5 py-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Line items ({items.length})
            </p>
            {items.length > 3 && (
              <button
                type="button"
                onClick={onToggleItems}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700"
              >
                {expanded ? (
                  <>
                    Show less <ChevronUp className="h-3 w-3" />
                  </>
                ) : (
                  <>
                    Show all {items.length} <ChevronDown className="h-3 w-3" />
                  </>
                )}
              </button>
            )}
          </div>

          <ul className="mt-2 space-y-1">
            {visibleItems.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-1.5 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-neutral-100 text-[10px] font-semibold text-neutral-500">
                    {item.position ?? "•"}
                  </span>
                  <FileText className="h-3 w-3 shrink-0 text-neutral-400" />
                  <span className="truncate font-medium text-neutral-800">
                    {item.item_title || "Untitled item"}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-3 text-neutral-500">
                  <span className="tabular-nums">
                    {item.quantity} × {fmtMoney(item.unit_price, item.currency)}
                  </span>
                  <span className="w-24 text-right font-semibold tabular-nums text-neutral-900">
                    {fmtMoney(item.total, item.currency)}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          {hiddenCount > 0 && !expanded && (
            <p className="mt-1.5 text-[11px] text-neutral-400">
              + {hiddenCount} more item{hiddenCount === 1 ? "" : "s"}
            </p>
          )}
        </div>
      )}

      {/* ── MONEY STRIP ── */}
      <div className="border-t border-neutral-100 px-5 py-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MoneyCell label="Total" value={fmtMoney(total, currency)} tone="default" />
          <MoneyCell
            label="Paid"
            value={fmtMoney(paid, currency)}
            tone="emerald"
            sub={showDeclared ? `Declared ${fmtMoney(declared, currency)}` : null}
          />
          <MoneyCell
            label="Balance"
            value={fmtMoney(balance, currency)}
            tone={balance > 0 ? "amber" : "default"}
          />
          <MoneyCell
            label="Issued"
            value={fmtDate(inv.created_at)}
            tone="default"
          />
        </div>

        {/* Progress */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-neutral-500">
            <span>Payment progress</span>
            <span className="font-semibold text-neutral-700">
              {pct.toFixed(0)}%
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                pct >= 100
                  ? "bg-emerald-500"
                  : pct > 0
                  ? "bg-red-500"
                  : "bg-neutral-300"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

/* ─────────── MoneyCell ─────────── */

function MoneyCell({ label, value, tone = "default", sub }) {
  const toneStyles = {
    default: "text-neutral-900",
    emerald: "text-emerald-600",
    amber: "text-amber-600",
    red: "text-red-600",
  };
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
        {label}
      </p>
      <p className={`mt-0.5 truncate text-sm font-bold tabular-nums ${toneStyles[tone]}`}>
        {value}
      </p>
      {sub && (
        <p className="mt-0.5 truncate text-[10px] text-neutral-400">{sub}</p>
      )}
    </div>
  );
}

/* ─────────── EmptyState ─────────── */

function EmptyState({ title, message, cta, onCta }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-neutral-200 bg-white p-10 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
        <Receipt className="h-6 w-6" />
      </div>
      <h2 className="mt-5 text-lg font-bold text-neutral-900">{title}</h2>
      <p className="mt-1.5 text-sm text-neutral-500">{message}</p>
      <button
        type="button"
        onClick={onCta}
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700"
      >
        <Plus className="h-4 w-4" />
        {cta}
      </button>
    </div>
  );
}

