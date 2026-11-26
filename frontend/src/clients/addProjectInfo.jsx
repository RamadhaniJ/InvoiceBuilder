import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Building2,
  Calendar,
  Coins,
  FileText,
  FolderPlus,
  User,
  X,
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

const STATUSES = [
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const STATUS_STYLES = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-600/20",
  IN_PROGRESS: "bg-blue-50 text-blue-700 ring-blue-600/20",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  CANCELLED: "bg-neutral-100 text-neutral-600 ring-neutral-500/20",
};

const todayISO = () => new Date().toISOString().slice(0, 10);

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

/**
 * Props:
 *  - isOpen    : boolean
 *  - onClose   : () => void
 *  - onSuccess : (project) => void
 *  - defaultCustomerId : number | string (optional preset)
 */
export default function AddProjectInfoPopup({
  isOpen = false,
  onClose,
  onSuccess,
  defaultCustomerId = null,
}) {
  const [isFetching, setIsFetching] = useState(false);
  const [customers, setCustomers] = useState([]);

  const [form, setForm] = useState({
    customer: "",
    project_title: "",
    start_date: "",
    due_date: "",
    project_description: "",
    project_cost: "",
    project_cost_currency: "TZS",
    project_status: "PENDING",
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const firstFieldRef = useRef(null);

  const showCustomerSelect = customers.length > 1;
  const activeCustomerId =
    form.customer ||
    defaultCustomerId ||
    (customers.length === 1 ? customers[0].id : "");

  const activeCurrency = useMemo(
    () => CURRENCIES.find((c) => c.code === form.project_cost_currency),
    [form.project_cost_currency]
  );

  /* Fetch customers on open */
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    (async () => {
      setIsFetching(true);
      try {
        const { data } = await api.get("customer/short/customer/");
        if (cancelled) return;
        const list = Array.isArray(data) ? data : data?.results ?? [];
        setCustomers(list);

        if (defaultCustomerId) {
          setForm((f) => ({ ...f, customer: defaultCustomerId }));
        } else if (list.length === 1) {
          setForm((f) => ({ ...f, customer: list[0].id }));
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error?.response?.data?.detail || "Could not load your clients."
          );
        }
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, defaultCustomerId]);

  /* Reset on open + focus */
  useEffect(() => {
    if (!isOpen) return;
    setForm({
      customer: "",
      project_title: "",
      start_date: "",
      due_date: "",
      project_description: "",
      project_cost: "",
      project_cost_currency: "TZS",
      project_status: "PENDING",
    });
    setErrors({});
    const t = setTimeout(() => firstFieldRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [isOpen]);

  /* Escape + body scroll lock */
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

  const validate = () => {
    const next = {};

    if (!activeCustomerId) next.customer = "Choose which client this project is for.";
    if (!form.project_title.trim())
      next.project_title = "Project title is required.";
    if (!form.start_date) next.start_date = "Start date is required.";
    if (!form.due_date) {
      next.due_date = "Due date is required.";
    } else if (form.start_date && form.due_date < form.start_date) {
      next.due_date = "Due date must be on or after the start date.";
    }

    const costNumber = Number(form.project_cost);
    if (!form.project_cost || Number.isNaN(costNumber)) {
      next.project_cost = "Enter a valid project cost.";
    } else if (costNumber <= 0) {
      next.project_cost = "Project cost must be greater than zero.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (isFetching) return toast.error("Still loading clients…");
    if (customers.length === 0)
      return toast.error("Add a client first, then create projects for them.");
    if (!validate()) return toast.error("Please fix the highlighted fields.");

    setIsSubmitting(true);
    try {
      const payload = {
        customer: activeCustomerId,
        project_title: form.project_title.trim(),
        start_date: form.start_date,
        due_date: form.due_date,
        project_description: form.project_description.trim(),
        project_cost: Number(form.project_cost),
        project_cost_currency: form.project_cost_currency,
        project_status: form.project_status,
      };

      const { data } = await api.post("customer/create/project/", payload);
      const saved = { ...payload, id: data?.id ?? Date.now(), ...data };

      toast.success(data?.message || "Project created successfully.");
      onSuccess?.(saved);
      onClose?.();
    } catch (error) {
      const data = error?.response?.data;
      if (!data) {
        toast.error("Network error. Please try again.");
      } else if (typeof data === "string") {
        toast.error(data);
      } else if (Array.isArray(data)) {
        data.forEach((m) => toast.error(String(m)));
      } else if (typeof data === "object") {
        const messages = [];
        Object.entries(data).forEach(([k, v]) => {
          (Array.isArray(v) ? v : [v]).forEach((msg) =>
            messages.push(
              ["detail", "message", "non_field_errors"].includes(k)
                ? String(msg)
                : `${k.replace(/_/g, " ")}: ${msg}`
            )
          );
        });
        if (messages.length) messages.forEach((m) => toast.error(m));
        else toast.error("Something went wrong.");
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

  /* Preview summary */
  const previewCost = Number(form.project_cost);
  const hasPreview =
    form.project_cost && !Number.isNaN(previewCost) && previewCost > 0;
  const selectedCustomer = customers.find((c) => c.id === activeCustomerId);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-project-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
              <FolderPlus className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="add-project-title"
                className="text-lg font-bold tracking-tight text-neutral-900"
              >
                Add project
              </h2>
              <p className="mt-0.5 text-sm text-neutral-500">
                Track a client project from kickoff to completion.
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
            {/* Loading */}
            {isFetching ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-200 bg-neutral-50/60 py-10">
                <GlobalLoader />
                <p className="mt-3 text-sm text-neutral-500">
                  Loading your clients…
                </p>
              </div>
            ) : customers.length === 0 ? (
              /* No customers */
              <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-red-600 ring-1 ring-inset ring-red-600/10">
                  <User className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-red-900">
                  No clients yet
                </p>
                <p className="mt-1 text-xs text-red-700/90">
                  Add a client first, then come back to create projects for them.
                </p>
              </div>
            ) : (
              <>
                {/* Customer picker */}
                {showCustomerSelect ? (
                  <Field
                    label="Project for"
                    required
                    error={errors.customer}
                    hint="The client this project belongs to."
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <User className="h-4 w-4" />
                      </span>
                      <select
                        ref={firstFieldRef}
                        value={activeCustomerId}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, customer: e.target.value }));
                          setErrors((p) =>
                            p.customer ? { ...p, customer: undefined } : p
                          );
                        }}
                        className={`${fieldClass(errors.customer)} appearance-none pl-9 pr-9`}
                      >
                        <option value="">Select a client…</option>
                        {customers.map((cust) => (
                          <option key={cust.id} value={cust.id}>
                            {cust.client_name}
                            {cust.client_company ? ` — ${cust.client_company}` : ""}
                          </option>
                        ))}
                      </select>
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        ▾
                      </span>
                    </div>
                  </Field>
                ) : (
                  /* Single client — show as read-only chip */
                  <div className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-4 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
                      <User className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                        Project for
                      </p>
                      <p className="truncate text-sm font-semibold text-neutral-900">
                        {customers[0].client_name}
                      </p>
                    </div>
                  </div>
                )}

                {/* Title + description */}
                <Field
                  label="Project title"
                  required
                  error={errors.project_title}
                >
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                      <FileText className="h-4 w-4" />
                    </span>
                    <input
                      value={form.project_title}
                      onChange={update("project_title")}
                      placeholder="Website redesign"
                      className={`${fieldClass(errors.project_title)} pl-9`}
                      autoComplete="off"
                    />
                  </div>
                </Field>

                <Field
                  label="Description"
                  error={errors.project_description}
                  hint="A short summary — visible to your team."
                >
                  <textarea
                    rows={2}
                    value={form.project_description}
                    onChange={update("project_description")}
                    placeholder="What is this project about?"
                    className={`${fieldClass(errors.project_description)} resize-none`}
                  />
                </Field>

                {/* Dates */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field
                    label="Start date"
                    required
                    error={errors.start_date}
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <Calendar className="h-4 w-4" />
                      </span>
                      <input
                        type="date"
                        value={form.start_date}
                        onChange={update("start_date")}
                        max={form.due_date || undefined}
                        className={`${fieldClass(errors.start_date)} pl-9`}
                      />
                    </div>
                  </Field>

                  <Field label="Due date" required error={errors.due_date}>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <Calendar className="h-4 w-4" />
                      </span>
                      <input
                        type="date"
                        value={form.due_date}
                        onChange={update("due_date")}
                        min={form.start_date || todayISO()}
                        className={`${fieldClass(errors.due_date)} pl-9`}
                      />
                    </div>
                  </Field>
                </div>

                {/* Cost + currency */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Field
                    label="Project cost"
                    required
                    error={errors.project_cost}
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
                        value={form.project_cost}
                        onChange={update("project_cost")}
                        placeholder="1500000"
                        className={`${fieldClass(errors.project_cost)} pl-9`}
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
                      value={form.project_cost_currency}
                      onChange={update("project_cost_currency")}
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

                {/* Status */}
                <Field
                  label="Status"
                  hint="You can change this anytime from the project page."
                >
                  <div className="flex flex-wrap gap-2">
                    {STATUSES.map((s) => {
                      const selected = form.project_status === s.value;
                      return (
                        <button
                          key={s.value}
                          type="button"
                          onClick={() =>
                            setForm((f) => ({ ...f, project_status: s.value }))
                          }
                          className={`inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset transition ${
                            selected
                              ? STATUS_STYLES[s.value]
                              : "bg-white text-neutral-500 ring-neutral-200 hover:bg-neutral-50"
                          }`}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </div>
                </Field>

                {/* Live preview */}
                {(hasPreview || form.start_date || form.due_date) && (
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      Preview
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-neutral-900">
                        <Building2 className="h-3.5 w-3.5 text-neutral-400" />
                        {selectedCustomer?.client_name ||
                          customers[0]?.client_name ||
                          "Client"}
                      </span>
                      <span className="text-neutral-300">·</span>
                      <span className="font-semibold text-red-600">
                        {hasPreview
                          ? `${activeCurrency?.code ?? ""} ${previewCost.toLocaleString()}`
                          : "No cost yet"}
                      </span>
                      {form.start_date && form.due_date && (
                        <>
                          <span className="text-neutral-300">·</span>
                          <span className="text-neutral-600">
                            {new Date(form.start_date).toLocaleDateString()} →{" "}
                            {new Date(form.due_date).toLocaleDateString()}
                          </span>
                        </>
                      )}
                      <span
                        className={`ml-auto inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                          STATUS_STYLES[form.project_status]
                        }`}
                      >
                        {STATUSES.find((s) => s.value === form.project_status)
                          ?.label ?? form.project_status}
                      </span>
                    </div>
                  </div>
                )}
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
              disabled={isSubmitting || isFetching || customers.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Saving…
                </>
              ) : (
                "Create project"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}