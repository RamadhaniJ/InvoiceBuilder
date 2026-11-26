import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Coins,
  FileText,
  FolderPlus,
  Hash,
  Plus,
  Receipt,
  Trash2,
  User,
  X,
} from "lucide-react";
import api from "../apis/apisPage";
import GlobalLoader from "../components/loader";

/* ─────────── constants ─────────── */

const CURRENCIES = ["TZS", "USD", "EUR", "KES", "UGX", "GBP"];

const STATUSES = [
  { value: "DRAFT", label: "Draft" },
  { value: "SENT", label: "Sent" },
  { value: "PARTIALLY_PAID", label: "Partially paid" },
  { value: "PAID", label: "Paid" },
  { value: "OVERDUE", label: "Overdue" },
  { value: "CANCELLED", label: "Cancelled" },
];

const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const newItem = () => ({
  key: uid(),
  title: "",
  quantity: "1",
  unit_price: "",
});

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

/* ─────────── page ─────────── */

export default function CreateInvoiceFormPage() {
  const navigate = useNavigate();

  /* data */
  const [customers, setCustomers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [projects, setProjects] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /* form */
  const [customerId, setCustomerId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [status, setStatus] = useState("DRAFT");
  const [paidAmount, setPaidAmount] = useState("");
  const [currency, setCurrency] = useState("TZS");

  const [items, setItems] = useState([newItem()]);
  const [errors, setErrors] = useState({});

  /* suggestions */
  const [suggestions, setSuggestions] = useState([]);
  const [suggestIdx, setSuggestIdx] = useState(-1);
  const [isSearching, setIsSearching] = useState(false);
  const blurTimer = useRef(null);

  /* ── initial fetch ── */
  useEffect(() => {
    (async () => {
      setIsFetching(true);
      try {
        const [rc, rco, rp] = await Promise.all([
          api.get("invoices/short/customer/"),
          api.get("invoices/short/companies/"),
          api.get("invoices/short/projects/"),
        ]);
        const c = Array.isArray(rc.data) ? rc.data : rc.data?.results ?? [];
        const co = Array.isArray(rco.data) ? rco.data : rco.data?.results ?? [];
        const p = Array.isArray(rp.data) ? rp.data : rp.data?.results ?? [];

        setCustomers(c);
        setCompanies(co);
        setProjects(p);

        if (c.length === 1) setCustomerId(c[0].id);
        if (co.length === 1) setCompanyId(co[0].id);
      } catch (err) {
        toast.error(
          err?.response?.data?.detail || "Could not load invoice form data."
        );
      } finally {
        setIsFetching(false);
      }
    })();
  }, []);

  /* ── suggestions (debounced) ── */
  useEffect(() => {
    if (suggestIdx < 0) return;
    const q = items[suggestIdx]?.title?.trim();
    if (!q || q.length < 1) {
      setSuggestions([]);
      return;
    }
    const t = setTimeout(async () => {
      setIsSearching(true);
      try {
        const { data } = await api.get(
          `invoices/short/scope/?search=${encodeURIComponent(q)}`
        );
        setSuggestions(Array.isArray(data) ? data : data?.results ?? []);
      } catch {
        setSuggestions([]);
      } finally {
        setIsSearching(false);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [items, suggestIdx]);

  /* ── item helpers ── */
  const updateItem = (idx, field, value) =>
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, [field]: value } : it))
    );

  const addItem = () => setItems((prev) => [...prev, newItem()]);

  const removeItem = (idx) =>
    setItems((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== idx)));

  const pickSuggestion = (idx, title) => {
    updateItem(idx, "title", title);
    setSuggestions([]);
    setSuggestIdx(-1);
  };

  /* ── totals ── */
  const subtotal = useMemo(
    () =>
      items.reduce((sum, it) => {
        const q = Number(it.quantity) || 0;
        const p = Number(it.unit_price) || 0;
        return sum + q * p;
      }, 0),
    [items]
  );

  const itemTotal = (it) =>
    (Number(it.quantity) || 0) * (Number(it.unit_price) || 0);

  /* ── submit ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const next = {};
    if (!customerId) next.customer = "Select a client.";
    if (!companyId) next.company = "Select a company.";
    if (!projectId) next.project = "Select a project.";
    if (!currency) next.currency = "Select a currency.";

    const paidNum = Number(paidAmount);
    if (!paidAmount || Number.isNaN(paidNum) || paidNum <= 0) {
      next.paid_amount = "Enter a valid paid amount (> 0).";
    }

    items.forEach((it, i) => {
      if (!it.unit_price || Number(it.unit_price) <= 0)
        next[`price_${i}`] = "Unit price required.";
      if (!it.quantity || Number(it.quantity) <= 0)
        next[`qty_${i}`] = "Quantity must be ≥ 1.";
    });

    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        customer: customerId,
        company: companyId,
        project: projectId,
        status,
        paid_amount: paidNum,
        currency,
        invoice_items: items.map((it, i) => ({
          item_title: it.title.trim(),
          quantity: Number(it.quantity) || 1,
          unit_price: Number(it.unit_price),
          currency,
          position: i + 1,
        })),
      };

      const { data } = await api.post("invoices/create/invoices/", payload);
      toast.success("Invoice created successfully.");
      navigate(`/dashboard-me/list/invoices/`);
    } catch (err) {
      const d = err?.response?.data;
      if (!d) toast.error("Network error. Please try again.");
      else if (typeof d === "string") toast.error(d);
      else if (Array.isArray(d)) d.forEach((m) => toast.error(String(m)));
      else {
        Object.entries(d).forEach(([k, v]) => {
          (Array.isArray(v) ? v : [v]).forEach((msg) =>
            toast.error(
              `${k.replace(/_/g, " ")}: ${typeof msg === "string" ? msg : JSON.stringify(msg)}`
            )
          );
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ── loading state ── */
  if (isFetching) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <GlobalLoader />
      </div>
    );
  }

  const noCustomers = customers.length === 0;
  const noCompanies = companies.length === 0;
  const noProjects = projects.length === 0;
  const showCompanySelect = companies.length > 1;

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 antialiased">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-10">
        {/* Back + header */}
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="group inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 transition hover:text-neutral-900"
        >
          <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-0.5" />
          Back
        </button>

        <header className="mt-4">
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
            Create invoice
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Bill a client for a project. Add line items and record the payment.
          </p>
        </header>

        {/* Warnings */}
        {(noCustomers || noCompanies || noProjects) && (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="text-sm text-amber-900">
                <p className="font-semibold">You need a few things first</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-amber-800">
                  {noCustomers && <li>No clients yet — add one from the Clients page.</li>}
                  {noCompanies && <li>No companies yet — add one from the Companies page.</li>}
                  {noProjects && <li>No projects yet — create one from a client page.</li>}
                </ul>
              </div>
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
        >
          {/* ── MAIN COLUMN ── */}
          <div className="space-y-6">
            {/* Parties */}
            <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold tracking-tight text-neutral-900">
                Invoice details
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Who is being billed, and which project is this for.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label="Client"
                  required
                  error={errors.customer}
                >
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                      <User className="h-4 w-4" />
                    </span>
                    <select
                      value={customerId}
                      onChange={(e) => {
                        setCustomerId(e.target.value);
                        setProjectId("");
                        setErrors((p) => (p.customer ? { ...p, customer: undefined } : p));
                      }}
                      className={`${fieldClass(errors.customer)} appearance-none pl-9 pr-9`}
                    >
                      <option value="">Select a client…</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.client_name}
                        </option>
                      ))}
                    </select>
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400">▾</span>
                  </div>
                </Field>

                {showCompanySelect ? (
                  <Field label="Company" required error={errors.company}>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <Building2 className="h-4 w-4" />
                      </span>
                      <select
                        value={companyId}
                        onChange={(e) => {
                          setCompanyId(e.target.value);
                          setErrors((p) => (p.company ? { ...p, company: undefined } : p));
                        }}
                        className={`${fieldClass(errors.company)} appearance-none pl-9 pr-9`}
                      >
                        <option value="">Select a company…</option>
                        {companies.map((co) => (
                          <option key={co.id} value={co.id}>
                            {co.company_name}
                          </option>
                        ))}
                      </select>
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400">▾</span>
                    </div>
                  </Field>
                ) : (
                  companies.length === 1 && (
                    <div className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-4 py-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
                        <Building2 className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                          Company
                        </p>
                        <p className="truncate text-sm font-semibold text-neutral-900">
                          {companies[0].company_name}
                        </p>
                      </div>
                    </div>
                  )
                )}

                <Field
                  label="Project"
                  required
                  error={errors.project}
                  className="sm:col-span-2"
                >
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                      <FolderPlus className="h-4 w-4" />
                    </span>
                    <select
                      value={projectId}
                      onChange={(e) => {
                        setProjectId(e.target.value);
                        setErrors((p) => (p.project ? { ...p, project: undefined } : p));
                      }}
                      className={`${fieldClass(errors.project)} appearance-none pl-9 pr-9`}
                    >
                      <option value="">Select a project…</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.project_title}
                        </option>
                      ))}
                    </select>
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400">▾</span>
                  </div>
                </Field>

                <Field label="Status">
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className={`${fieldClass(false)} appearance-none pr-9`}
                  >
                    {STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Currency" required error={errors.currency}>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className={`${fieldClass(errors.currency)} appearance-none pr-9`}
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label="Paid amount"
                  required
                  error={errors.paid_amount}
                  hint="Amount being paid now (must be > 0)."
                  className="sm:col-span-2"
                >
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                      <Coins className="h-4 w-4" />
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={paidAmount}
                      onChange={(e) => {
                        setPaidAmount(e.target.value);
                        setErrors((p) => (p.paid_amount ? { ...p, paid_amount: undefined } : p));
                      }}
                      placeholder="500000"
                      className={`${fieldClass(errors.paid_amount)} pl-9 pr-12`}
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-400">
                      {currency}
                    </span>
                  </div>
                </Field>
              </div>
            </section>

            {/* Line items */}
            <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold tracking-tight text-neutral-900">
                    Line items
                  </h2>
                  <p className="mt-1 text-sm text-neutral-500">
                    What is this invoice charging for?
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {items.map((item, idx) => (
                  <div
                    key={item.key}
                    className="rounded-xl border border-neutral-200 bg-neutral-50/40 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 ring-1 ring-inset ring-neutral-200">
                        <Hash className="h-3 w-3" />
                        {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        disabled={items.length === 1}
                        aria-label="Remove item"
                        className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                      {/* Title with suggestions */}
                      <div className="relative sm:col-span-12">
                        <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                          Title
                        </label>
                        <div className="relative">
                          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                            <FileText className="h-4 w-4" />
                          </span>
                          <input
                            value={item.title}
                            onChange={(e) => {
                              updateItem(idx, "title", e.target.value);
                              setSuggestIdx(idx);
                            }}
                            onFocus={() => setSuggestIdx(idx)}
                            onBlur={() => {
                              blurTimer.current = setTimeout(
                                () => setSuggestIdx((cur) => (cur === idx ? -1 : cur)),
                                150
                              );
                            }}
                            placeholder="e.g. Homepage design"
                            className={`${fieldClass(false)} pl-9`}
                            autoComplete="off"
                          />
                        </div>

                        {suggestIdx === idx &&
                          item.title.trim().length >= 2 &&
                          (suggestions.length > 0 || isSearching) && (
                            <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-lg">
                              {isSearching ? (
                                <div className="flex items-center gap-2 px-3 py-2.5 text-xs text-neutral-500">
                                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-neutral-300 border-t-red-600" />
                                  Searching…
                                </div>
                              ) : (
                                suggestions.slice(0, 6).map((s) => (
                                  <button
                                    key={s.id}
                                    type="button"
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      if (blurTimer.current) clearTimeout(blurTimer.current);
                                      pickSuggestion(idx, s.title);
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-neutral-700 transition hover:bg-red-50 hover:text-red-700"
                                  >
                                    <FileText className="h-3.5 w-3.5 text-neutral-400" />
                                    {s.title}
                                  </button>
                                ))
                              )}
                            </div>
                          )}
                      </div>

                      {/* Description */}
                      {/* <div className="sm:col-span-12">
                        <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                          Description<span className="text-red-600">*</span>
                        </label>
                        <textarea
                          rows={2}
                          value={item.description}
                          onChange={(e) => updateItem(idx, "description", e.target.value)}
                          placeholder="What does this line cover?"
                          className={`${fieldClass(errors[`desc_${idx}`])} resize-none`}
                        />
                        {errors[`desc_${idx}`] && (
                          <p className="mt-1 text-xs font-medium text-red-600">
                            {errors[`desc_${idx}`]}
                          </p>
                        )}
                      </div> */}

                      <div className="sm:col-span-3">
                        <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                          Quantity
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={item.quantity}
                          onChange={(e) => updateItem(idx, "quantity", e.target.value)}
                          className={fieldClass(errors[`qty_${idx}`])}
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                          Unit price<span className="text-red-600">*</span>
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={item.unit_price}
                          onChange={(e) => updateItem(idx, "unit_price", e.target.value)}
                          placeholder="0.00"
                          className={fieldClass(errors[`price_${idx}`])}
                        />
                        {errors[`price_${idx}`] && (
                          <p className="mt-1 text-xs font-medium text-red-600">
                            {errors[`price_${idx}`]}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-5">
                        <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                          Total
                        </label>
                        <div className="flex h-[42px] items-center justify-between rounded-xl border border-neutral-200 bg-white px-3.5 text-sm">
                          <span className="text-xs font-semibold text-neutral-400">
                            {currency}
                          </span>
                          <span className="font-semibold text-neutral-900">
                            {itemTotal(item).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="flex items-center justify-between mt-5" >
                <div>

                </div>
                 <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:border-red-300 hover:text-red-600"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add item
                </button>
              </div>


            </section>
          </div>

          {/* ── SIDEBAR ── */}
          <aside className="lg:sticky lg:top-6 lg:self-start">
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-semibold tracking-tight text-neutral-900">
                Summary
              </h3>

              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-neutral-500">Items</dt>
                  <dd className="font-medium text-neutral-900">{items.length}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-neutral-500">Subtotal</dt>
                  <dd className="font-semibold text-neutral-900">
                    {currency} {subtotal.toLocaleString()}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-neutral-500">Paid now</dt>
                  <dd className="font-semibold text-red-600">
                    {currency} {Number(paidAmount || 0).toLocaleString()}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 rounded-xl border border-neutral-100 bg-neutral-50/60 p-3 text-xs leading-relaxed text-neutral-500">
                <p className="font-semibold text-neutral-700">
                  Backend handles the rest
                </p>
                <p className="mt-1">
                  Invoice type (PROFORMA / FULL) is decided from the project's payment
                  history. Currency must match the project's cost currency.
                </p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || noCustomers || noCompanies || noProjects}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Creating…
                  </>
                ) : (
                  <>
                    <Receipt className="h-4 w-4" />
                    Create invoice
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => navigate(-1)}
                disabled={isSubmitting}
                className="mt-2 inline-flex w-full items-center justify-center rounded-xl border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-60"
              >
                Cancel
              </button>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}