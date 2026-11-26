import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Coins,
  FileText,
  FolderPlus,
  Layers,
  ListPlus,
  X,
} from "lucide-react";
import api from "../apis/apisPage";
import GlobalLoader from "../components/loader";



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
 *  - onSuccess : (scope) => void
 *  - defaultProjectId : number | string (optional preset)
 *  - defaultCurrency  : string           (optional, e.g. from parent project)
 */
export default function AddProjectScopeInfoPopup({
  isOpen = false,
  onClose,
  onSuccess,
  defaultProjectId = null,
}) {
  const [isFetching, setIsFetching] = useState(false);
  const [projects, setProjects] = useState([]);

  const [form, setForm] = useState({
    project: "",
    title: "",
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const firstFieldRef = useRef(null);

  const showProjectSelect = projects.length > 1;
  const activeProjectId =
    form.project ||
    defaultProjectId ||
    (projects.length === 1 ? projects[0].id : "");


  /* Fetch projects on open */
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    (async () => {
      setIsFetching(true);
      try {
        const { data } = await api.get("customer/short/project/");
        if (cancelled) return;
        const list = Array.isArray(data) ? data : data?.results ?? [];
        setProjects(list);

        if (defaultProjectId) {
          setForm((f) => ({ ...f, project: defaultProjectId }));
        } else if (list.length === 1) {
          setForm((f) => ({ ...f, project: list[0].id }));
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error?.response?.data?.detail || "Could not load your projects."
          );
        }
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, defaultProjectId]);

  /* Reset on open + focus */
  useEffect(() => {
    if (!isOpen) return;
    setForm({
      project: "",
      title: "",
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

    if (!activeProjectId)
      next.project = "Choose which project this scope belongs to.";
    if (!form.title.trim()) next.title = "Scope title is required.";

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (isFetching) return toast.error("Still loading projects…");
    if (projects.length === 0)
      return toast.error("Add a project first, then create scopes for it.");
    if (!validate()) return toast.error("Please fix the highlighted fields.");

    setIsSubmitting(true);
    try {
      const payload = {
        project: activeProjectId,
        title: form.title.trim(),
      };

      const { data } = await api.post("customer/create/scope/", payload);
      const saved = { ...payload, id: data?.id ?? Date.now(), ...data };

      toast.success(data?.message || "Scope added successfully.");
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

  
  const selectedProject = projects.find((p) => p.id === activeProjectId);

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
        aria-labelledby="add-scope-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
              <ListPlus className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="add-scope-title"
                className="text-lg font-bold tracking-tight text-neutral-900"
              >
                Add project scope
              </h2>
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
                  Loading your projects…
                </p>
              </div>
            ) : projects.length === 0 ? (
              /* No projects */
              <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-red-600 ring-1 ring-inset ring-red-600/10">
                  <FolderPlus className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-red-900">
                  No projects yet
                </p>
                <p className="mt-1 text-xs text-red-700/90">
                  Create a project first, then add scopes to it.
                </p>
              </div>
            ) : (
              <>
                {/* Project picker */}
                {showProjectSelect ? (
                  <Field
                    label="Belongs to project"
                    required
                    error={errors.project}
                    hint="Which project does this scope belong to?"
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <FolderPlus className="h-4 w-4" />
                      </span>
                      <select
                        ref={firstFieldRef}
                        value={activeProjectId}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, project: e.target.value }));
                          setErrors((p) =>
                            p.project ? { ...p, project: undefined } : p
                          );
                        }}
                        className={`${fieldClass(errors.project)} appearance-none pl-9 pr-9`}
                      >
                        <option value="">Select a project…</option>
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
                ) : (
                  /* Single project — read-only chip */
                  <div className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-4 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
                      <FolderPlus className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                        Belongs to project
                      </p>
                      <p className="truncate text-sm font-semibold text-neutral-900">
                        {projects[0].project_title}
                      </p>
                    </div>
                  </div>
                 )}

                {/* Title */}
                <Field label="Scope title" required error={errors.title}>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                      <FileText className="h-4 w-4" />
                    </span>
                    <input
                      ref={showProjectSelect ? undefined : firstFieldRef}
                      value={form.title}
                      onChange={update("title")}
                      placeholder="Homepage design"
                      className={`${fieldClass(errors.title)} pl-9`}
                      autoComplete="off"
                    />
                  </div>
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
              disabled={isSubmitting || isFetching || projects.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Saving…
                </>
              ) : (
                "Add scope"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}