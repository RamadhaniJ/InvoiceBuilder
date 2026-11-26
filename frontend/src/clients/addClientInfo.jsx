import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Building2,
  Check,
  Hash,
  Mail,
  MapPin,
  Phone,
  User,
  UserPlus,
  X,
} from "lucide-react";
import api from "../apis/apisPage";
import GlobalLoader from "../components/loader";

const fieldBase =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-neutral-900 shadow-sm outline-none transition placeholder:text-neutral-400 focus:ring-2 focus:ring-red-500/20 disabled:cursor-not-allowed disabled:bg-neutral-50";

const fieldClass = (hasError) =>
  `${fieldBase} ${
    hasError
      ? "border-red-400 focus:border-red-500"
      : "border-neutral-200 focus:border-red-400"
  }`;

function Field({ label, required, error, hint, children }) {
  return (
    <div>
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

/**
 * Props:
 *  - isOpen    : boolean
 *  - onClose   : () => void
 *  - onSuccess : (customer) => void
 *  - defaultCompanyId : number | string (optional preset — e.g. from a company page)
 */
export default function AddCustomerInfoPopup({
  isOpen = false,
  onClose,
  onSuccess,
  defaultCompanyId = null,
}) {
  const [isFetching, setIsFetching] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [selectedCompId, setSelectedCompId] = useState("");

  const [form, setForm] = useState({
    client_name: "",
    client_company: "",
    client_email: "",
    client_phone: "",
    client_address: "",
    client_tin: "",
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const firstFieldRef = useRef(null);

  const showSelector = companies.length > 1;
  const activeCompanyId =
    selectedCompId ||
    defaultCompanyId ||
    (companies.length === 1 ? companies[0].id : "");

  /* Fetch companies when the modal opens */
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const fetchCompanies = async () => {
      setIsFetching(true);
      try {
        const { data } = await api.get("customer/short/companies/");
        if (cancelled) return;
        const list = Array.isArray(data) ? data : data?.results ?? [];
        setCompanies(list);

        // Auto-select: default > single company > none
        if (defaultCompanyId) {
          setSelectedCompId(defaultCompanyId);
        } else if (list.length === 1) {
          setSelectedCompId(list[0].id);
        } else {
          setSelectedCompId("");
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error?.response?.data?.detail || "Could not load your companies."
          );
        }
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    };

    fetchCompanies();
    return () => {
      cancelled = true;
    };
  }, [isOpen, defaultCompanyId]);

  /* Reset + focus on open */
  useEffect(() => {
    if (!isOpen) return;
    setForm({
      client_name: "",
      client_company: "",
      client_email: "",
      client_phone: "",
      client_address: "",
      client_tin: "",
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

  const needsCompanyChoice = showSelector && !activeCompanyId;

  const validate = () => {
    const next = {};
    if (!form.client_name.trim())
      next.client_name = "Client name is required.";
    if (!form.client_phone.trim())
      next.client_phone = "Phone number is required.";
    if (form.client_email.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.client_email.trim())) {
      next.client_email = "Enter a valid email address.";
    }
    if (needsCompanyChoice) next.company = "Choose which company serves this client.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (isFetching) {
      toast.error("Still loading your companies…");
      return;
    }
    if (companies.length === 0) {
      toast.error("You need to add a company before adding clients.");
      return;
    }
    if (!validate()) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        serving_company: activeCompanyId,
        client_name: form.client_name.trim(),
        client_company: form.client_company.trim(),
        client_email: form.client_email.trim(),
        client_phone: form.client_phone.trim(),
        client_address: form.client_address.trim(),
        client_tin: form.client_tin.trim(),
      };

      const { data } = await api.post("customer/create/customer/", payload);
      const saved = { ...payload, id: data?.id ?? Date.now(), ...data };

      toast.success(data?.message || "Client added successfully.");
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
        aria-labelledby="add-client-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
              <UserPlus className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="add-client-title"
                className="text-lg font-bold tracking-tight text-neutral-900"
              >
                Add client
              </h2>
              <p className="mt-0.5 text-sm text-neutral-500">
                Save a client so you can invoice them in one click.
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
            {/* Loading companies */}
            {isFetching ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-200 bg-neutral-50/60 py-10">
                <GlobalLoader />
                <p className="mt-3 text-sm text-neutral-500">
                  Loading your companies…
                </p>
              </div>
            ) : companies.length === 0 ? (
              /* No companies at all */
              <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-red-600 ring-1 ring-inset ring-red-600/10">
                  <Building2 className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-red-900">
                  No company to serve this client yet
                </p>
                <p className="mt-1 text-xs text-red-700/90">
                  Add a company first, then come back to save clients.
                </p>
              </div>
            ) : (
              <>
                {/* Company selector — only when 2+ */}
                {showSelector && (
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label className="block text-sm font-medium text-neutral-700">
                        Serving company
                        <span className="ml-0.5 text-red-600">*</span>
                      </label>
                      <span className="text-xs text-neutral-400">
                        {companies.length} available
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {companies.map((comp) => {
                        const selected = activeCompanyId === comp.id;
                        return (
                          <button
                            key={comp.id}
                            type="button"
                            onClick={() => {
                              setSelectedCompId(comp.id);
                              setErrors((p) =>
                                p.company ? { ...p, company: undefined } : p
                              );
                            }}
                            className={`flex items-center gap-3 rounded-xl border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${
                              selected
                                ? "border-red-300 bg-red-50/60 ring-1 ring-red-500/20"
                                : "border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50"
                            }`}
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-neutral-100 ring-1 ring-inset ring-black/5">
                              {comp.company_logo ? (
                                <img
                                  src={comp.company_logo}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <Building2 className="h-4 w-4 text-neutral-400" />
                              )}
                            </div>
                            <span
                              className={`min-w-0 flex-1 truncate text-sm font-medium ${
                                selected
                                  ? "text-red-900"
                                  : "text-neutral-800"
                              }`}
                            >
                              {comp.company_name}
                            </span>
                            {selected && (
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-600 text-white">
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {errors.company && (
                      <p className="mt-2 text-xs font-medium text-red-600">
                        {errors.company}
                      </p>
                    )}
                  </div>
                )}

                {/* Client fields */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field
                    label="Client name"
                    required
                    error={errors.client_name}
                    hint="Person or business you're billing."
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <User className="h-4 w-4" />
                      </span>
                      <input
                        ref={firstFieldRef}
                        value={form.client_name}
                        onChange={update("client_name")}
                        placeholder="Jane Doe"
                        className={`${fieldClass(errors.client_name)} pl-9`}
                        autoComplete="off"
                      />
                    </div>
                  </Field>

                  <Field label="Client company" error={errors.client_company}>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <Building2 className="h-4 w-4" />
                      </span>
                      <input
                        value={form.client_company}
                        onChange={update("client_company")}
                        placeholder="Acme Corp (optional)"
                        className={`${fieldClass(errors.client_company)} pl-9`}
                        autoComplete="off"
                      />
                    </div>
                  </Field>

                  <Field
                    label="Email"
                    error={errors.client_email}
                    hint="Where the invoice will be sent."
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <Mail className="h-4 w-4" />
                      </span>
                      <input
                        type="email"
                        value={form.client_email}
                        onChange={update("client_email")}
                        placeholder="client@acme.com"
                        className={`${fieldClass(errors.client_email)} pl-9`}
                        autoComplete="off"
                      />
                    </div>
                  </Field>

                  <Field
                    label="Phone"
                    required
                    error={errors.client_phone}
                    hint="Mobile preferred."
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <Phone className="h-4 w-4" />
                      </span>
                      <input
                        type="tel"
                        value={form.client_phone}
                        onChange={update("client_phone")}
                        placeholder="+255 700 000 000"
                        className={`${fieldClass(errors.client_phone)} pl-9`}
                        autoComplete="off"
                      />
                    </div>
                  </Field>

                  <Field
                    label="TIN number"
                    error={errors.client_tin}
                    className="sm:col-span-1"
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <Hash className="h-4 w-4" />
                      </span>
                      <input
                        value={form.client_tin}
                        onChange={update("client_tin")}
                        placeholder="123-456-789"
                        className={`${fieldClass(errors.client_tin)} pl-9`}
                        autoComplete="off"
                      />
                    </div>
                  </Field>

                  <Field
                    label="Address"
                    error={errors.client_address}
                    className="sm:col-span-2"
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-3 text-neutral-400">
                        <MapPin className="h-4 w-4" />
                      </span>
                      <textarea
                        rows={2}
                        value={form.client_address}
                        onChange={update("client_address")}
                        placeholder="Street, City, Country"
                        className={`${fieldClass(errors.client_address)} resize-none pl-9`}
                      />
                    </div>
                  </Field>
                </div>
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
              disabled={isSubmitting || isFetching || companies.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Saving…
                </>
              ) : (
                "Add client"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}