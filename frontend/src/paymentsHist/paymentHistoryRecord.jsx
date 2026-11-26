import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import api from "../apis/apisPage";
import {
  Loader2, Plus, Edit2, Trash2, X, Search, Calendar,
  Coins, CircleDollarSign, Receipt, Hash, User2,
  Banknote, CheckCircle2, Circle, FileText, CreditCard,
  ArrowRight,
  DownloadCloud,
} from "lucide-react";

/* ══════════════════════════════════════════════════════════
   Constants
   ══════════════════════════════════════════════════════════ */

const CURRENCIES = ["TZS", "USD", "EUR", "KES", "UGX", "GBP"];

const INVOICE_BADGE = {
  PROFORMA_INVOICE: "bg-amber-50 text-amber-700 ring-amber-600/20",
  FULL_INVOICE: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};
const INVOICE_LABEL = {
  PROFORMA_INVOICE: "Proforma",
  FULL_INVOICE: "Full invoice",
};

const FIELD_BASE =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-neutral-900 shadow-sm outline-none transition placeholder:text-neutral-400 focus:ring-2 focus:ring-red-500/20 disabled:cursor-not-allowed disabled:bg-neutral-50";

const fieldClass = (hasError) =>
  `${FIELD_BASE} ${hasError ? "border-red-400 focus:border-red-500" : "border-neutral-200 focus:border-red-400"}`;

function Field({ label, required, error, hint, children, className = "" }) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-sm font-medium text-neutral-700">
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-neutral-400">{hint}</p>
      ) : null}
    </div>
  );
}

const EMPTY_FORM = {
  invoice: null,          // full invoice object kwa display
  items_paid: [],         // array of strings
  method_used: "",
  amount_paid: "",
  currency: "TZS",
  reference_number: "",
  description: "",
  paid_at: "",
};

/* ── Helpers ─────────────────────────────────────────────── */

const formatMoney = (amount, currency) => {
  if (amount == null || amount === "") return "—";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 0,
    }).format(Number(amount));
  } catch {
    return `${Number(amount).toLocaleString()} ${currency || ""}`.trim();
  }
};

const formatDateTime = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const toDatetimeLocal = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

const normalizeItemsPaid = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    return value.split(",").map((s) => s.trim()).filter(Boolean);
  }
  return [];
};

/* ══════════════════════════════════════════════════════════
   Main Page
   ══════════════════════════════════════════════════════════ */

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [isFetching, setIsFetching] = useState(true);

  // Form modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [itemInput, setItemInput] = useState("");
  const itemInputRef = useRef(null);

  // Invoice picker
  const [invoiceOptions, setInvoiceOptions] = useState([]);
  const [invoiceQuery, setInvoiceQuery] = useState("");
  const [invoicePickerOpen, setInvoicePickerOpen] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  // Delete
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [downloadingId, setDownlaodingId] = useState(null);

  /* ── Fetch payments ───────────────────────────────────── */
  const fetchPayments = async () => {
    setIsFetching(true);
    try {
      const resp = await api.get("payments/list/payments/");
      setPayments(resp.data || []);
    } catch (error) {
      toast.error(
        error?.response?.data?.detail || "Could not load payments."
      );
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  /* ── Invoice search (debounced) ───────────────────────── */
  useEffect(() => {
    if (!invoicePickerOpen) return;
    const timer = setTimeout(async () => {
      setInvoiceLoading(true);
      try {
        const resp = await api.get("payments/list/mini-invoice/", {
          params: { search: invoiceQuery.trim() },
        });
        setInvoiceOptions(resp.data || []);
      } catch (err) {
        toast.error(
          err?.response?.data?.detail || "Could not load invoices."
        );
      } finally {
        setInvoiceLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [invoiceQuery, invoicePickerOpen]);

  /* ── Body lock + Esc ──────────────────────────────────── */
  useEffect(() => {
    const anyOpen = formOpen || deleteTarget;
    if (!anyOpen) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (formOpen && !submitting) closeForm();
      if (deleteTarget && !deleting) setDeleteTarget(null);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [formOpen, deleteTarget, submitting, deleting]);

  /* ── Form open / close ────────────────────────────────── */
  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setItemInput("");
    setErrors({});
    setInvoiceQuery("");
    setInvoiceOptions([]);
    setFormOpen(true);
  };

  const openEdit = (payment) => {
    setEditing(payment);
    const items = normalizeItemsPaid(payment.items_paid);
    setForm({
      invoice: payment.invoice
        ? {
            id: payment.invoice,
            invoice_code: payment.invoice_code,
            invoice_type: payment.invoice_type,
            project_title: payment.project_title,
            client_name: payment.client_name,
            amount_to_pay: payment.amount_paid,
            currency: payment.currency,
          }
        : null,
      items_paid: items,
      method_used: payment.method_used || "",
      amount_paid: payment.amount_paid ? String(payment.amount_paid) : "",
      currency: payment.currency || "TZS",
      reference_number: payment.reference_number || "",
      description: payment.description || "",
      paid_at: toDatetimeLocal(payment.paid_at),
    });
    setItemInput("");
    setErrors({});
    setInvoiceQuery("");
    setInvoiceOptions([]);
    setFormOpen(true);
  };

  const closeForm = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditing(null);
    setInvoicePickerOpen(false);
  };

  /* ── Items chip handlers ──────────────────────────────── */
  const commitItemInput = () => {
    const trimmed = itemInput.trim();
    if (!trimmed) return;
    if (form.items_paid.includes(trimmed)) {
      setItemInput("");
      return;
    }
    setForm((prev) => ({
      ...prev,
      items_paid: [...prev.items_paid, trimmed],
    }));
    setItemInput("");
  };

  const removeItem = (idx) => {
    setForm((prev) => ({
      ...prev,
      items_paid: prev.items_paid.filter((_, i) => i !== idx),
    }));
  };

  const onItemKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commitItemInput();
    } else if (
      e.key === "Backspace" &&
      itemInput === "" &&
      form.items_paid.length > 0
    ) {
      removeItem(form.items_paid.length - 1);
    }
  };

  /* ── Pick invoice ─────────────────────────────────────── */
  const pickInvoice = (invoice) => {
    setForm((prev) => ({
      ...prev,
      invoice,
      currency: invoice.currency || prev.currency,
      amount_paid: prev.amount_paid || String(invoice.amount_to_pay || ""),
    }));
    setInvoicePickerOpen(false);
    setInvoiceQuery("");
    setErrors((p) => ({ ...p, invoice: undefined }));
  };

  /* ── Validate ─────────────────────────────────────────── */
  const validate = () => {
    const next = {};
    if (!form.invoice) next.invoice = "Choose an invoice.";

    if (form.items_paid.length === 0) {
      next.items_paid = "Add at least one item.";
    }

    const amt = Number(form.amount_paid);
    if (form.amount_paid === "" || Number.isNaN(amt)) {
      next.amount_paid = "Enter a valid amount.";
    } else if (amt <= 0) {
      next.amount_paid = "Amount must be greater than zero.";
    }

    if (!form.method_used.trim()) {
      next.method_used = "Method is required.";
    }

    if (!form.paid_at) next.paid_at = "Payment date is required.";

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  /* ── Submit ───────────────────────────────────────────── */
  const submitForm = async (e) => {
    e.preventDefault();
    if (submitting) return;

    // Commiti item iliyo kwenye input kama bado haijacommit
    if (itemInput.trim()) {
      const trimmed = itemInput.trim();
      if (!form.items_paid.includes(trimmed)) {
        form.items_paid = [...form.items_paid, trimmed];
        setForm((p) => ({ ...p, items_paid: form.items_paid }));
      }
      setItemInput("");
    }

    if (!validate()) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        invoice: form.invoice.id,
        items_paid: form.items_paid,
        method_used: form.method_used.trim(),
        amount_paid: Number(form.amount_paid),
        currency: form.currency,
        reference_number: form.reference_number.trim(),
        description: form.description.trim(),
        paid_at: form.paid_at,
      };

      if (editing) {
        await api.patch(`payments/update/payments/${editing.id}/`, payload);
        toast.success("Payment updated.");
      } else {
        await api.post("payments/create/payments/", payload);
        toast.success("Payment recorded.");
      }

      setFormOpen(false);
      setEditing(null);
      await fetchPayments();
    } catch (error) {
      showApiErrors(error);
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Delete ───────────────────────────────────────────── */
  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`payments/update/payments/${deleteTarget.id}/`);
      toast.success("Payment deleted.");
      setDeleteTarget(null);
      await fetchPayments();
    } catch {
      toast.error("Could not delete payment.");
    } finally {
      setDeleting(false);
    }
  };






  const downloadReceipt = async (pay)=> {
    if (downloadingId) return;
     setDownlaodingId(pay.id);

     try{
      const resp = await api.get(`payments/download/receipt/${pay.id}/`, {
        responseType: 'blob',
      });
      const blob = new Blob([resp.data], {type: "application/pdf"});
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.setAttribute("download", `${pay.receipt_code}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success("Receipt downloaded");


     }catch(error){
       let msg = "Could not download Receipt.";
    if (error.response?.data instanceof Blob) {
      try {
        const text = await error.response.data.text();
        const parsed = JSON.parse(text);
        msg = parsed.detail || msg;
      } catch {
        /* ignore */
      }
    }
    toast.error(msg);
     }finally{
      setDownlaodingId(null);
     }
   }



  /* ── API errors formatter ─────────────────────────────── */
  function showApiErrors(error) {
    const data = error?.response?.data;
    if (!data) return toast.error("Network error. Try again.");
    if (typeof data === "string") return toast.error(data);
    if (Array.isArray(data))
      return data.forEach((m) => toast.error(String(m)));
    if (typeof data === "object") {
      const msgs = [];
      Object.entries(data).forEach(([k, v]) => {
        (Array.isArray(v) ? v : [v]).forEach((msg) =>
          msgs.push(
            ["detail", "message", "non_field_errors"].includes(k)
              ? String(msg)
              : `${k.replace(/_/g, " ")}: ${msg}`
          )
        );
      });
      msgs.length
        ? msgs.forEach((m) => toast.error(m))
        : toast.error("Something went wrong.");
    }
  }

  /* ── Loading ──────────────────────────────────────────── */
  if (isFetching) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <div className="flex flex-col items-center gap-3 text-neutral-500">
          <Loader2 className="h-8 w-8 animate-spin text-red-600" />
          <p className="text-sm">Loading payments…</p>
        </div>
      </div>
    );
  }

  /* ── Render ───────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
              Payments & receipts
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              {payments.length === 0
                ? "Record your first payment to get started."
                : `${payments.length} payment${payments.length === 1 ? "" : "s"} recorded.`}
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus-visible:ring-2 focus-visible:ring-red-500 sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            New payment
          </button>
        </header>

        {/* Empty state */}
        {payments.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-neutral-200 bg-white px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <Receipt className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-neutral-900">
              No payments yet
            </h2>
            <p className="mt-1 max-w-sm text-sm text-neutral-500">
              Record a payment against an invoice — a receipt will be generated
              automatically.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              <Plus className="h-4 w-4" />
              Record first payment
            </button>
          </div>
        ) : (
          <ul className="mt-8 space-y-4">
            {payments.map((p) => {
              const items = normalizeItemsPaid(p.items_paid);
              return (
                <li
                  key={p.id}
                  className="group rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:border-red-200 hover:shadow-md"
                >
                  {/* Header */}
                  <div className="flex flex-col gap-3 border-b border-neutral-100 px-6 py-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                            INVOICE_BADGE[p.invoice_type] ||
                            INVOICE_BADGE.PROFORMA_INVOICE
                          }`}
                        >
                          {INVOICE_LABEL[p.invoice_type] || p.invoice_type}
                        </span>
                        <span className="font-mono text-xs text-neutral-500">
                          {p.invoice_code}
                        </span>
                        <span className="text-xs text-neutral-400">·</span>
                        <span className="text-xs text-neutral-400">
                          {formatDateTime(p.paid_at)}
                        </span>
                      </div>
                      <p className="mt-2 text-base font-semibold text-neutral-900">
                        {p.project_title || "—"}
                      </p>
                      {p.client_name && (
                        <p className="inline-flex items-center gap-1.5 text-sm text-neutral-500">
                          <User2 className="h-3.5 w-3.5" />
                          {p.client_name}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-start gap-3">
                      <div className="text-right">
                        <p className="text-xl font-bold text-neutral-900">
                          {formatMoney(p.amount_paid, p.currency)}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {p.method_used}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                         <button
                            type="button"
                            onClick={() => downloadReceipt(p)}
                            disabled={downloadingId === p.id}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold text-neutral-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                            aria-label={`Download ${p.receipt_code}`}
                          >
                            {downloadingId === p.id ? (
                              <><Loader2 className="h-3 w-3 animate-spin" /> Preparing…</>
                            ) : (
                              <><DownloadCloud className="h-3 w-3" /> Receipt</>
                            )}
                        </button>

                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                          aria-label="Edit payment"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                          aria-label="Delete payment"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-3">
                    {/* Items paid */}
                    <div className="sm:col-span-2">
                      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                        Items paid
                      </p>
                      {items.length === 0 ? (
                        <p className="text-xs text-neutral-400">No items listed.</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {items.map((item, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/10"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {item}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Reference */}
                    <div>
                      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                        Reference
                      </p>
                      {p.reference_number ? (
                        <p className="inline-flex items-center gap-1.5 font-mono text-sm text-neutral-800">
                          <CreditCard className="h-3.5 w-3.5 text-neutral-400" />
                          {p.reference_number}
                        </p>
                      ) : (
                        <p className="text-xs text-neutral-400">—</p>
                      )}
                    </div>
                  </div>

                  {/* Description strip */}
                  {p.description && (
                    <div className="border-t border-neutral-100 px-6 py-3">
                      <p className="text-xs text-neutral-500">
                        <FileText className="mr-1.5 inline h-3.5 w-3.5 text-neutral-400" />
                        {p.description}
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* ═════════ FORM MODAL ═════════ */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <div
            className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
            onClick={closeForm}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
                  <Receipt className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-neutral-900">
                    {editing ? "Edit payment" : "New payment"}
                  </h2>
                  <p className="mt-0.5 text-sm text-neutral-500">
                    {editing
                      ? "Update this payment record."
                      : "Record a payment against an invoice."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeForm}
                disabled={submitting}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-50"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitForm} className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-6">
                {/* Invoice picker */}
                <Field label="Invoice" required error={errors.invoice}>
                  <div className="relative">
                    {form.invoice ? (
                      <div className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 shadow-sm">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-neutral-900">
                            {form.invoice.project_title}
                          </p>
                          <p className="truncate text-xs text-neutral-500">
                            {form.invoice.client_name} ·{" "}
                            {form.invoice.invoice_code} ·{" "}
                            {form.invoice.amount_to_pay}{" "}
                            {form.invoice.currency}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({ ...p, invoice: null }))
                          }
                          className="ml-2 rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-red-600"
                          aria-label="Change invoice"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                          <input
                            value={invoiceQuery}
                            onChange={(e) => setInvoiceQuery(e.target.value)}
                            onFocus={() => setInvoicePickerOpen(true)}
                            placeholder="Search invoice, project, or client…"
                            className={`${fieldClass(errors.invoice)} pl-9`}
                          />
                        </div>
                        {invoicePickerOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-10"
                              onClick={() => setInvoicePickerOpen(false)}
                            />
                            <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1 shadow-lg">
                              {invoiceLoading ? (
                                <div className="flex items-center justify-center py-4">
                                  <Loader2 className="h-4 w-4 animate-spin text-red-600" />
                                </div>
                              ) : invoiceOptions.length === 0 ? (
                                <p className="px-3 py-3 text-xs text-neutral-500">
                                  No invoices found.
                                </p>
                              ) : (
                                invoiceOptions.map((inv) => (
                                  <button
                                    key={inv.id}
                                    type="button"
                                    onClick={() => pickInvoice(inv)}
                                    className="group flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-red-50"
                                  >
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-xs font-bold text-red-600 ring-1 ring-inset ring-red-600/10 group-hover:bg-red-100">
                                      {(inv.client_name || inv.project_title || "?")[0].toUpperCase()}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="truncate text-sm font-semibold text-neutral-900">
                                          {inv.project_title || "—"}
                                        </p>
                                        <span className="shrink-0 rounded-md bg-neutral-100 px-1.5 py-0.5 text-[10px] font-bold text-neutral-600 group-hover:bg-white">
                                          {inv.currency}
                                        </span>
                                      </div>
                                      <p className="mt-0.5 truncate text-xs text-neutral-500">
                                        {inv.client_name || "No client"}
                                      </p>
                                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 text-[11px] text-neutral-400">
                                        <span className="inline-flex items-center gap-1 font-medium text-neutral-600">
                                          <Coins className="h-3 w-3" />
                                          {formatMoney(inv.amount_to_pay, inv.currency)}
                                        </span>
                                        <span className="inline-flex items-center gap-1 font-mono">
                                          {inv.invoice_code}
                                        </span>
                                      </div>
                                    </div>
                                  </button>
                                ))
                              )}
                            </div>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </Field>

                {/* Items paid chips */}
                <Field label="Items paid" required error={errors.items_paid}>
                  <div
                    onClick={() => itemInputRef.current?.focus()}
                    className={`flex min-h-[44px] flex-wrap items-center gap-1.5 rounded-xl border bg-white px-3 py-2 shadow-sm transition focus-within:ring-2 focus-within:ring-red-500/20 ${
                      errors.items_paid
                        ? "border-red-400"
                        : "border-neutral-200 focus-within:border-red-400"
                    } cursor-text`}
                  >
                    {form.items_paid.map((item, idx) => (
                      <span
                        key={`${item}-${idx}`}
                        className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/10"
                      >
                        {item}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeItem(idx);
                          }}
                          className="rounded-full p-0.5 text-red-500 hover:bg-red-100 hover:text-red-700"
                          aria-label={`Remove ${item}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    <input
                      ref={itemInputRef}
                      value={itemInput}
                      onChange={(e) => setItemInput(e.target.value)}
                      onKeyDown={onItemKeyDown}
                      onBlur={commitItemInput}
                      placeholder={
                        form.items_paid.length === 0
                          ? "e.g. Logo design, Run Ads…"
                          : "Add another…"
                      }
                      className="min-w-[120px] flex-1 border-0 bg-transparent px-1 py-0.5 text-sm outline-none placeholder:text-neutral-400"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-neutral-400">
                    Type an item and press <kbd className="rounded bg-neutral-100 px-1 font-mono text-[10px]">Enter</kbd> to add.
                  </p>
                </Field>

                {/* Amount + currency */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Field
                    label="Amount paid"
                    required
                    error={errors.amount_paid}
                    className="sm:col-span-2"
                  >
                    <div className="relative">
                      <CircleDollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        value={form.amount_paid}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            amount_paid: e.target.value,
                          }))
                        }
                        placeholder="1000"
                        className={`${fieldClass(errors.amount_paid)} pl-9`}
                      />
                    </div>
                  </Field>

                  <Field label="Currency" required>
                    <select
                      value={form.currency}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, currency: e.target.value }))
                      }
                      className={`${fieldClass(false)} appearance-none`}
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                {/* Method + reference */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field
                    label="Method used"
                    required
                    error={errors.method_used}
                    hint="e.g. Bank transfer, Cash, M-Pesa"
                  >
                    <div className="relative">
                      <Banknote className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                      <input
                        value={form.method_used}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            method_used: e.target.value,
                          }))
                        }
                        placeholder="Bank transfer"
                        className={`${fieldClass(errors.method_used)} pl-9`}
                      />
                    </div>
                  </Field>

                  <Field label="Reference number" error={errors.reference_number}>
                    <div className="relative">
                      <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                      <input
                        value={form.reference_number}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            reference_number: e.target.value,
                          }))
                        }
                        placeholder="e.g. TXN-9921"
                        className={`${fieldClass(errors.reference_number)} pl-9`}
                      />
                    </div>
                  </Field>
                </div>

                {/* Paid at */}
                <Field
                  label="Paid at"
                  required
                  error={errors.paid_at}
                  hint="When the payment actually happened."
                >
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="datetime-local"
                      value={form.paid_at}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, paid_at: e.target.value }))
                      }
                      className={`${fieldClass(errors.paid_at)} pl-9`}
                    />
                  </div>
                </Field>

                {/* Description */}
                <Field label="Description" error={errors.description}>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                    placeholder="Any notes about this payment…"
                    className={`${fieldClass(errors.description)} resize-none`}
                  />
                </Field>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-neutral-100 bg-neutral-50/70 px-6 py-4">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={submitting}
                  className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 hover:bg-red-700 disabled:opacity-70"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving…
                    </>
                  ) : editing ? (
                    "Save changes"
                  ) : (
                    "Record payment"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════════ DELETE CONFIRM ═════════ */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <div
            className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
            onClick={() => !deleting && setDeleteTarget(null)}
            aria-hidden="true"
          />
          <div className="relative w-full max-w-sm overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl">
            <div className="px-6 pb-2 pt-6">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
                <Trash2 className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-center text-lg font-bold text-neutral-900">
                Delete this payment?
              </h3>
              <p className="mt-1 text-center text-sm text-neutral-500">
                <span className="font-semibold text-neutral-700">
                  {formatMoney(deleteTarget.amount_paid, deleteTarget.currency)}
                </span>{" "}
                on {deleteTarget.invoice_code} will be removed.
                <br />
                This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center gap-3 px-6 pb-6 pt-5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-1 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-70"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Deleting…
                  </>
                ) : (
                  "Yes, delete"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
