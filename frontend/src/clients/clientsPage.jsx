// pages/ClientsPage.jsx
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import api from "../apis/apisPage";
import GlobalLoader from "../components/loader";
import {
  Building2,
  Edit2,
  Hash,
  Mail,
  MapPin,
  Phone,
  Plus,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
  Loader2,
} from "lucide-react";

const FIELD_BASE =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-neutral-900 shadow-sm outline-none transition placeholder:text-neutral-400 focus:ring-2 focus:ring-red-500/20 disabled:cursor-not-allowed disabled:bg-neutral-50";

const fieldClass = (hasError) =>
  `${FIELD_BASE} ${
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

const EMPTY_FORM = {
  full_name: "",
  company_name: "",
  email_address: "",
  phone_number: "",
  address: "",
  tin_number: "",
};

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [isFetching, setIsFetching] = useState(true);

  // Add/Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const firstFieldRef = useRef(null);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // ── Fetch ───────────────────────────────────────────────────
  const fetchClients = async () => {
    setIsFetching(true);
    try {
      const resp = await api.get("clients/create/list/client/");
      setClients(resp.data || []);
    } catch (error) {
      toast.error(
        error?.response?.data?.detail || "Could not load your clients."
      );
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  // ── Modal body-scroll lock + Esc ────────────────────────────
  useEffect(() => {
    if (!formOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !isSubmitting) closeForm();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Focus first field
    setTimeout(() => firstFieldRef.current?.focus(), 100);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [formOpen, isSubmitting]);

  useEffect(() => {
    if (!deleteTarget) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !isDeleting) setDeleteTarget(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [deleteTarget, isDeleting]);

  // ── Form handlers ──────────────────────────────────────────
  const updateField = (key) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const validate = () => {
    const next = {};
    if (!form.full_name.trim()) next.full_name = "Client name is required.";

    const email = form.email_address.trim();
    const phone = form.phone_number.trim();

    if (!email && !phone) {
      next.phone_number = "Provide an email or phone number.";
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email_address = "Enter a valid email address.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const openAddModal = () => {
    setEditingClient(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setFormOpen(true);
  };

  const openEditModal = (client) => {
    setEditingClient(client);
    setForm({
      full_name: client.full_name || "",
      company_name: client.company_name || "",
      email_address: client.email_address || "",
      phone_number: client.phone_number || "",
      address: client.address || "",
      tin_number: client.tin_number || "",
    });
    setErrors({});
    setFormOpen(true);
  };

  const closeForm = () => {
    if (isSubmitting) return;
    setFormOpen(false);
    setEditingClient(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validate()) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        full_name: form.full_name.trim(),
        company_name: form.company_name.trim(),
        email_address: form.email_address.trim(),
        phone_number: form.phone_number.trim(),
        address: form.address.trim(),
        tin_number: form.tin_number.trim(),
      };

      if (editingClient) {
        await api.patch(
          `clients/update/delete/client/${editingClient.id}/`,
          payload
        );
        toast.success("Client updated.");
      } else {
        await api.post("clients/create/list/client/", payload);
        toast.success("Client added.");
      }

      setFormOpen(false);
      setEditingClient(null);
      await fetchClients();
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

  // ── Delete ─────────────────────────────────────────────────
  const confirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      await api.delete(`clients/update/delete/client/${deleteTarget.id}/`);
      toast.success("Client deleted.");
      setDeleteTarget(null);
      await fetchClients();
    } catch {
      toast.error("Could not delete client.");
    } finally {
      setIsDeleting(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────
  if (isFetching) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <div className="flex flex-col items-center gap-3 text-neutral-500">
          <Loader2 className="h-8 w-8 animate-spin text-red-600" />
          <p className="text-sm">Loading clients…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
              Your clients
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              {clients.length === 0
                ? "Add your first client to get started."
                : `${clients.length} client${clients.length === 1 ? "" : "s"} in your directory.`}
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            Add client
          </button>
        </header>

        {/* Empty state */}
        {clients.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-neutral-200 bg-white px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <Users className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-neutral-900">
              No clients yet
            </h2>
            <p className="mt-1 max-w-sm text-sm text-neutral-500">
              Start by adding a client — you'll be able to send them invoices
              and track payments.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700"
            >
              <Plus className="h-4 w-4" />
              Add your first client
            </button>
          </div>
        ) : (
          <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {clients.map((client) => (
              <li
                key={client.id}
                className="group relative rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm transition hover:border-red-200 hover:shadow-md"
              >
                {/* Actions */}
                <div className="absolute right-3 top-3 flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => openEditModal(client)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                    aria-label={`Edit ${client.full_name}`}
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(client)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                    aria-label={`Delete ${client.full_name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Avatar + name */}
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-600 text-sm font-bold text-white shadow-sm">
                    {client.full_name?.charAt(0)?.toUpperCase() || "?"}
                  </div>
                  <div className="min-w-0 pr-16">
                    <p className="truncate text-base font-semibold text-neutral-900">
                      {client.full_name}
                    </p>
                    {client.company_name && (
                      <p className="truncate text-sm text-neutral-500">
                        {client.company_name}
                      </p>
                    )}
                  </div>
                </div>

                {/* Details */}
                <div className="mt-4 space-y-2 border-t border-neutral-100 pt-4 text-sm">
                  {client.email_address && (
                    <div className="flex items-center gap-2 text-neutral-600">
                      <Mail className="h-4 w-4 shrink-0 text-neutral-400" />
                      <span className="truncate">{client.email_address}</span>
                    </div>
                  )}
                  {client.phone_number && (
                    <div className="flex items-center gap-2 text-neutral-600">
                      <Phone className="h-4 w-4 shrink-0 text-neutral-400" />
                      <span>{client.phone_number}</span>
                    </div>
                  )}
                  {client.address && (
                    <div className="flex items-center gap-2 text-neutral-600">
                      <MapPin className="h-4 w-4 shrink-0 text-neutral-400" />
                      <span className="truncate">{client.address}</span>
                    </div>
                  )}
                  {client.tin_number && (
                    <div className="flex items-center gap-2 text-neutral-600">
                      <Hash className="h-4 w-4 shrink-0 text-neutral-400" />
                      <span className="font-mono text-xs">{client.tin_number}</span>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ── Add / Edit Modal ─────────────────────────────────── */}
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
            aria-labelledby="client-modal-title"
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
                    id="client-modal-title"
                    className="text-lg font-bold tracking-tight text-neutral-900"
                  >
                    {editingClient ? "Edit client" : "Add new client"}
                  </h2>
                  <p className="mt-0.5 text-sm text-neutral-500">
                    {editingClient
                      ? "Update this client's details."
                      : "Add someone you bill or receive payments from."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeForm}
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
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field
                    label="Client full name"
                    required
                    error={errors.full_name}
                    hint="Person or business you're billing."
                    className="sm:col-span-2"
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <User className="h-4 w-4" />
                      </span>
                      <input
                        ref={firstFieldRef}
                        value={form.full_name}
                        onChange={updateField("full_name")}
                        placeholder="Jane Doe"
                        className={`${fieldClass(errors.full_name)} pl-9`}
                        autoComplete="off"
                      />
                    </div>
                  </Field>

                  <Field
                    label="Company"
                    error={errors.company_name}
                    className="sm:col-span-2"
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <Building2 className="h-4 w-4" />
                      </span>
                      <input
                        value={form.company_name}
                        onChange={updateField("company_name")}
                        placeholder="Sarafu Corp (optional)"
                        className={`${fieldClass(errors.company_name)} pl-9`}
                        autoComplete="off"
                      />
                    </div>
                  </Field>

                  <Field
                    label="Email"
                    error={errors.email_address}
                    hint="Where invoices will be sent."
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <Mail className="h-4 w-4" />
                      </span>
                      <input
                        type="email"
                        value={form.email_address}
                        onChange={updateField("email_address")}
                        placeholder="client@acme.com"
                        className={`${fieldClass(errors.email_address)} pl-9`}
                        autoComplete="off"
                      />
                    </div>
                  </Field>

                  <Field
                    label="Phone"
                    error={errors.phone_number}
                    hint="Mobile preferred."
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <Phone className="h-4 w-4" />
                      </span>
                      <input
                        type="tel"
                        value={form.phone_number}
                        onChange={updateField("phone_number")}
                        placeholder="+255 700 000 000"
                        className={`${fieldClass(errors.phone_number)} pl-9`}
                        autoComplete="off"
                      />
                    </div>
                  </Field>

                  <Field label="TIN number" error={errors.tin_number}>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                        <Hash className="h-4 w-4" />
                      </span>
                      <input
                        value={form.tin_number}
                        onChange={updateField("tin_number")}
                        placeholder="123-456-789"
                        className={`${fieldClass(errors.tin_number)} pl-9`}
                        autoComplete="off"
                      />
                    </div>
                  </Field>

                  <Field
                    label="Address"
                    error={errors.address}
                    className="sm:col-span-2"
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-3 text-neutral-400">
                        <MapPin className="h-4 w-4" />
                      </span>
                      <textarea
                        rows={2}
                        value={form.address}
                        onChange={updateField("address")}
                        placeholder="Street, City, Country"
                        className={`${fieldClass(errors.address)} resize-none pl-9`}
                      />
                    </div>
                  </Field>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 border-t border-neutral-100 bg-neutral-50/70 px-6 py-4">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={isSubmitting}
                  className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving…
                    </>
                  ) : editingClient ? (
                    "Save changes"
                  ) : (
                    "Add client"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Modal ─────────────────────────────────────── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <div
            className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
            onClick={() => !isDeleting && setDeleteTarget(null)}
            aria-hidden="true"
          />
          <div className="relative w-full max-w-sm overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl">
            <div className="px-6 pb-2 pt-6">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
                <Trash2 className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-center text-lg font-bold text-neutral-900">
                Delete this client?
              </h3>
              <p className="mt-1 text-center text-sm text-neutral-500">
                <span className="font-semibold text-neutral-700">
                  {deleteTarget.full_name}
                </span>{" "}
                will be removed permanently.
                <br />
                This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center gap-3 px-6 pb-6 pt-5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="flex-1 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isDeleting ? (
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


