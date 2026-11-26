import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
 Calendar, Coins, CreditCard, FileText, FolderPlus, Hash, Receipt, Wallet, X 
} from "lucide-react";
import api from "../apis/apisPage";
import GlobalLoader from "../components/loader";

/* ─────────────── constants ─────────────── */

const CURRENCIES = [
  { code: "TZS", label: "TZS — Tanzanian Shilling", symbol: "Tsh" },
  { code: "USD", label: "USD — US Dollar", symbol: "$" },
  { code: "EUR", label: "EUR — Euro", symbol: "€" },
  { code: "GBP", label: "GBP — British Pound", symbol: "£" },
  { code: "KES", label: "KES — Kenyan Shilling", symbol: "Ksh" },
  { code: "UGX", label: "UGX — Ugandan Shilling", symbol: "USh" },
];


const PAYMENT_METHOD_SUGGESTION = [
  "Cash",
  "M-Pesa",
  "Tigo Pesa",
  "Airtel Money",
  "HaloPesa",
  "Azam Pesa",
  "Bank Transfer",
  "Direct Bank Deposit",
  "Cheque",
  "Visa/Mastercard",
  "Online Gateway",
  "Credit Note",
  "Barter/Exchange",
];





const nowLocalISO = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16); 
};
/* ─────────────── shared field ─────────────── */

const fieldBase =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-neutral-900 shadow-sm outline-none transition placeholder:text-neutral-400 focus:ring-2 focus:ring-red-500/20 disabled:cursor-not-allowed disabled:bg-neutral-50";

const fieldClass = (hasError) =>
  `${fieldBase} ${
    hasError
      ? "border-red-400 focus:border-red-500"
      : "border-neutral-200 focus:border-red-400"
  }`;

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

/* ─────────────── modal ─────────────── */

export default function AddProjectPaymentHistoryPopup({
  isOpen = false,
  onClose,
  onSuccess,
  defaultProjectId = null,
  defaultInvoiceId = null,
}) {
  const [isFetching, setIsFetching] = useState(false);
  const [projects, setProjects] = useState([]);
  const [invoices, setInvoices] = useState([]);

  const [form, setForm] = useState({
    project: "",
    invoice: "",
    paid_on: "",
    payment_method:"",
    amount_paid: "",
    currency: "TZS",
    reference_number: "",
    description: "",
    paid_at: nowLocalISO(),
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const firstFieldRef = useRef(null);

  /* ── IMPORTANT: no auto-filtering, no auto-resolution from single option.
        User has full control. Only defaults fill in. ── */
  const activeProjectId = form.project || defaultProjectId || "";
  const activeInvoiceId = form.invoice || defaultInvoiceId || "";

  const activeCurrency = useMemo(
    () => CURRENCIES.find((c) => c.code === form.currency),
    [form.currency]
  );

  /* Fetch projects + invoices */
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    (async () => {
      setIsFetching(true);
      try {
        const [projRes, invRes] = await Promise.all([
          api.get("customer/short/project/"),
          api.get("customer/short/invoices/"),
        ]);
        if (cancelled) return;

        const projectList = Array.isArray(projRes.data)
          ? projRes.data
          : projRes.data?.results ?? [];
        const invoiceList = Array.isArray(invRes.data)
          ? invRes.data
          : invRes.data?.results ?? [];

        setProjects(projectList);
        setInvoices(invoiceList);

        // Prefill defaults if provided (single-option auto-select is OK as a
        // convenience — user can still clear and pick differently)
        setForm((f) => {
          const next = { ...f };
          if (defaultProjectId) next.project = defaultProjectId;
          else if (projectList.length === 1) next.project = projectList[0].id;

          if (defaultInvoiceId) next.invoice = defaultInvoiceId;
          else if (invoiceList.length === 1) next.invoice = invoiceList[0].id;

          return next;
        });
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error?.response?.data?.detail || "Could not load project data."
          );
        }
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, defaultProjectId, defaultInvoiceId]);

  /* Inherit currency from selected project (optional, only if it has one) */
  useEffect(() => {
    if (!activeProjectId) return;
    const proj = projects.find((p) => String(p.id) === String(activeProjectId));
    const projCurrency = proj?.project_cost_currency || proj?.currency || null;
    if (projCurrency) {
      setForm((f) =>
        f.currency === projCurrency ? f : { ...f, currency: projCurrency }
      );
    }
  }, [activeProjectId, projects]);

  /* Reset on open */
  useEffect(() => {
    if (!isOpen) return;
    setForm({
      project: "",
      invoice: "",
      paid_on: "",
      payment_method:"",
      amount_paid: "",
      currency: "TZS",
      reference_number: "",
      description: "",
      paid_at: nowLocalISO(),
    });
    setErrors({});
    const t = setTimeout(() => firstFieldRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [isOpen]);

  /* Escape + scroll lock */
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !isSubmitting) onClose?.();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, isSubmitting, onClose]);

  const update = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((p) => (p[key] ? { ...p, [key]: undefined } : p));
  };

  /* No more clearing invoice when project changes — full control */
  const handleProjectChange = (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, project: value }));
    setErrors((p) => (p.project ? { ...p, project: undefined } : p));
  };

  const validate = () => {
    const next = {};

    // At least one of project / invoice must be selected
    if (!activeProjectId && !activeInvoiceId) {
      next.project = "Pick a project or an invoice for this payment.";
    }

    const amountNumber = Number(form.amount_paid);
    if (!form.amount_paid || Number.isNaN(amountNumber)) {
      next.amount_paid = "Enter a valid amount.";
    } else if (amountNumber <= 0) {
      next.amount_paid = "Amount must be greater than zero.";
    }

if (!form.paid_at) next.paid_at = "Payment date & time is required.";
else if (form.paid_at > nowLocalISO()) {
  next.paid_at = "Payment date cannot be in the future.";
}

    if (!form.paid_on.trim()) {
      next.paid_on = "Describe what this payment is for.";
    }

    if (!form.payment_method.trim()) {
  next.payment_method = "Select or type a payment method.";
}

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (isFetching) return toast.error("Still loading project data…");
    if (!validate()) return toast.error("Please fix the highlighted fields.");

    setIsSubmitting(true);
    try {
      const payload = {
        project: activeProjectId || null,
        invoice: activeInvoiceId || null,
        paid_on: form.paid_on.trim(),
        payment_method:form.payment_method.trim(),
        amount_paid: Number(form.amount_paid),
        currency: form.currency,
        reference_number: form.reference_number.trim(),
        description: form.description.trim(),
        paid_at: form.paid_at,
      };

      const { data } = await api.post("customer/create/payments/", payload);
      const saved = { ...payload, id: data?.id ?? Date.now(), ...data };

      toast.success(data?.message || "Payment recorded successfully.");
      onSuccess?.(saved);
      onClose?.();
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
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (isSubmitting) return;
    onClose?.();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div
        className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
        onClick={handleClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-payment-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
              <Wallet className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="add-payment-title"
                className="text-lg font-bold tracking-tight text-neutral-900"
              >
                Record payment
              </h2>
              <p className="mt-0.5 text-sm text-neutral-500">
                Log a payment against a project or an invoice.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label="Close"
            className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-6">
            {isFetching ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-200 bg-neutral-50/60 py-10">
                <GlobalLoader />
                <p className="mt-3 text-sm text-neutral-500">
                  Loading projects and invoices…
                </p>
              </div>
            ) : projects.length === 0 && invoices.length === 0 ? (
              <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-red-600 ring-1 ring-inset ring-red-600/10">
                  <FolderPlus className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-red-900">
                  Nothing to link yet
                </p>
                <p className="mt-1 text-xs text-red-700/90">
                  Create a project or invoice first, then record payments.
                </p>
              </div>
            ) : (
              <>
                {/* Project picker — always shown when projects exist, no filtering */}
                {projects.length > 0 ? (
                  <Field
                    label="Project (optional)"
                    error={errors.project}
                    hint="Pick a project, an invoice below, or both — your choice."
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <FolderPlus className="h-4 w-4" />
                      </span>
                      <select
                        ref={firstFieldRef}
                        value={form.project}
                        onChange={handleProjectChange}
                        className={`${fieldClass(errors.project)} appearance-none pl-9 pr-9`}
                      >
                        <option value="">No project</option>
                        {projects.map((pro) => ( 
                          <option key={pro.id} value={pro.id}>
                            {pro.project_title}
                          </option>
                        ))}
                      </select>
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        ▾
                      </span>
                    </div>
                  </Field>
                ) : null}

                {/* Invoice picker — always shown when invoices exist, no filtering */}
                {invoices.length > 0 ? (
                  <Field
                    label="Invoice (optional)"
                    error={errors.invoice}
                    hint="All invoices are shown — pick any one."
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <Receipt className="h-4 w-4" />
                      </span>
                      <select
                        value={form.invoice}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, invoice: e.target.value }));
                          setErrors((p) =>
                            p.invoice ? { ...p, invoice: undefined } : p
                          );
                        }}
                        className={`${fieldClass(errors.invoice)} appearance-none pl-9 pr-9`}
                      >
                        <option value="">No invoice</option>
                        {invoices.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {`#${inv.invoice_code} · ${
                              inv.invoice_type === "PROFORMA_INVOICE"
                                ? "Proforma"
                                : "Invoice"
                            } · ${inv.customer_name || "—"} · ${
                              inv.project_title || ""
                            }`}
                          </option>
                        ))}
                      </select>
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        ▾
                      </span>
                    </div>
                  </Field>
                ) : (
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50/60 p-4 text-xs text-neutral-500">
                    No invoices yet — you can still record a payment against the
                    project.
                  </div>
                )}

                {/* What was paid for */}
                <Field
                  label="What was paid for?"
                  required
                  error={errors.paid_on}
                  hint="e.g. Logo design, web development, SEO retainer."
                >
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                      <FileText className="h-4 w-4" />
                    </span>
                    <input
                      type="text"
                      value={form.paid_on}
                      onChange={update("paid_on")}
                      placeholder="Logo design, web dev, SEO…"
                      className={`${fieldClass(errors.paid_on)} pl-9`}
                    />
                  </div>
                </Field>




                              <Field
                                    label="Payment method"
                                    required
                                    error={errors.payment_method}
                                    hint="Pick a suggestion or type your own (e.g. M-Pesa, Bank Transfer)"
                                  >
                                    <div className="relative">
                                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                                        <CreditCard className="h-4 w-4" />
                                      </span>
                                      <input
                                        list="payment-method-suggestions"
                                        type="text"
                                        value={form.payment_method}
                                        onChange={update("payment_method")}
                                        placeholder="M-Pesa, Bank Transfer…"
                                        className={`${fieldClass(errors.payment_method)} pl-9`}
                                        autoComplete="off"
                                      />
                                      <datalist id="payment-method-suggestions">
                                        {PAYMENT_METHOD_SUGGESTION.map((m) => (
                                          <option key={m} value={m} />
                                        ))}
                                      </datalist>
                                    </div>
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
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <Coins className="h-4 w-4" />
                      </span>
                      <input
                        inputMode="decimal"
                        type="number"
                        min="0"
                        step="any"
                        value={form.amount_paid}
                        onChange={update("amount_paid")}
                        placeholder="500000"
                        className={`${fieldClass(errors.amount_paid)} pl-9`}
                      />
                      {activeCurrency && (
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-400">
                          {activeCurrency.code}
                        </span>
                      )}
                    </div>
                  </Field>

                  <Field label="Currency" required>
                    <select
                      value={form.currency}
                      onChange={update("currency")}
                      className={`${fieldClass(false)} appearance-none pr-9`}
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                {/* Reference + date */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field
                    label="Reference number"
                    error={errors.reference_number}
                    hint="Transaction ID, receipt number, etc."
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <Hash className="h-4 w-4" />
                      </span>
                      <input
                        value={form.reference_number}
                        onChange={update("reference_number")}
                        placeholder="e.g. MPESA-ABC123"
                        className={`${fieldClass(errors.reference_number)} pl-9`}
                        autoComplete="off"
                      />
                    </div>
                  </Field>

              <Field label="Paid at (Date & Time)" required error={errors.paid_at}>
  <div className="relative">
    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
      <Calendar className="h-4 w-4" />
    </span>
    <input
      type="datetime-local"  // 👈 Badilisha kutoka "date" kwenda "datetime-local"
      value={form.paid_at}
      onChange={update("paid_at")}
      max={nowLocalISO()}    // 👈 Zuia tarehe za baada ya sasa
      className={`${fieldClass(errors.paid_at)} pl-9`}
    />
  </div>
</Field>
                </div>

                {/* Description */}
                <Field
                  label="Description"
                  error={errors.description}
                  hint="Optional note for your records."
                >
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={update("description")}
                    placeholder="Deposit received for phase 1"
                    className={`${fieldClass(errors.description)} resize-none`}
                  />
                </Field>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-neutral-100 bg-neutral-50/70 px-6 py-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isFetching}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Saving…
                </>
              ) : (
                "Record payment"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
