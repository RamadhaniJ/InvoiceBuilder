
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  Banknote,
  Building2,
  Calendar,
  ChevronDown,
  Clock,
  FileText,
  FolderPlus,
  Hash,
  Layers,
  Link2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Receipt,
  Search,
  Trash2,
  User2,
  X,
  CalendarDays,
  CheckCircle2,
  UserCheck,
  ArrowUpRight,
  Wallet2Icon,
} from "lucide-react";
import api from "../apis/apisPage";
import AddCustomerInfoPopup from "./addClientInfo";
import AddProjectInfoPopup from "./addProjectInfo";
import AddProjectScopeInfoPopup from "./addProjectScope";
import AddProjectPaymentHistoryPopup from "./paymentHistory";

/* ─────────────────── constants ─────────────────── */

const PROJECT_STATUS_OPTIONS = [
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const PROJECT_STATUS_STYLES = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-600/20",
  IN_PROGRESS: "bg-blue-50 text-blue-700 ring-blue-600/20",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  CANCELLED: "bg-neutral-100 text-neutral-600 ring-neutral-500/20",
};

const PAYMENT_STATUS_STYLES = {
  Paid: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
};

/* ─────────────────── helpers ─────────────────── */

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase() || "?";

const fmtMoney = (amount, currency) => {
  const n = Number(amount);
  if (amount === null || amount === undefined || amount === "")
    return "—";
  return `${currency ?? ""} ${Number.isNaN(n) ? amount : n.toLocaleString()}`.trim();
};

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";

const fmtDateTime = (d) => (d ? new Date(d).toLocaleString() : "—");

/* ─────────────────── small building blocks ─────────────────── */

function InfoRow({ icon: Icon, label, children, href }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon
        className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
          {label}
        </p>
        <div className="mt-0.5 truncate text-sm font-medium text-neutral-700">
          {href ? (
            <a
              href={href}
              className="text-red-600 underline-offset-2 hover:underline"
            >
              {children}
            </a>
          ) : (
            children || "—"
          )}
        </div>
      </div>
    </div>
  );
}

function IconButton({ children, onClick, title, variant = "default", disabled }) {
  const styles =
    variant === "danger"
      ? "text-neutral-400 hover:bg-red-50 hover:text-red-600"
      : "text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700";
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:cursor-not-allowed disabled:opacity-50 ${styles}`}
    >
      {children}
    </button>
  );
}

function SectionHeader({ title, count, action, icon: Icon }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        {Icon && <Icon className="h-4 w-4 text-neutral-400" />}
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
          {title}
          {typeof count === "number" && (
            <span className="ml-1.5 rounded-full bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-600">
              {count}
            </span>
          )}
        </h4>
      </div>
      {action}
    </div>
  );
}

/* ─────────────────── page ─────────────────── */

export default function MainClientListPage() {
  const navigate = useNavigate();

  const [clientData, setClientData] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [query, setQuery] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [expandedProjects, setExpandedProjects] = useState(new Set());

  /* Modal state */
  const [clientModal, setClientModal] = useState({ open: false });
  const [projectModal, setProjectModal] = useState({
    open: false,
    customerId: null,
  });
  const [scopeModal, setScopeModal] = useState({
    open: false,
    projectId: null,
  });
  const [paymentModal, setPaymentModal] = useState({
    open: false,
    projectId: null,
  });

  /* ── Data ────────────────────────────────────── */
  const fetchClientData = async () => {
    setIsFetching(true);
    try {
      const { data } = await api.get("customer/list/clients/");
      const list = Array.isArray(data) ? data : data?.results ?? [];
      setClientData(list);
    } catch (error) {
      toast.error(
        error?.response?.data?.detail || "Could not load clients."
      );
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    fetchClientData();
  }, []);

  /* Auto-expand the first project of each client */
  useEffect(() => {
    if (clientData.length === 0) return;
    const next = new Set();
    clientData.forEach((cli) => {
      const first = cli.project_info?.[0];
      if (first?.id) next.add(first.id);
    });
    setExpandedProjects(next);
  }, [clientData]);

  /* ── Search ──────────────────────────────────── */
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clientData;
    return clientData.filter((cli) => {
      const info = cli.customer_info || {};
      return [
        info.client_name,
        info.client_company,
        info.client_email,
        info.client_phone,
        info.serving_company,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [clientData, query]);

  /* ── Delete client ───────────────────────────── */
  const handleDeleteClient = async (id) => {
    if (!window.confirm("Delete this client and all their projects?")) return;
    setDeletingId(id);
    try {
      await api.delete(`customer/update/customer/${id}/`);
      setClientData((prev) =>
        prev.filter((c) => c.customer_info?.id !== id)
      );
      toast.success("Client removed.");
    } catch (error) {
      toast.error(
        error?.response?.data?.detail || "Could not delete client."
      );
    } finally {
      setDeletingId(null);
    }
  };

  /* ── Edit client (needs a dedicated editor popup) ── */
  const handleEditClient = () => {
    toast.info("Client editor coming soon.");
  };

  /* ── Change project status (optimistic) ──────── */
  const handleStatusChange = async (projectId, newStatus) => {
    const snapshot = clientData;
    setClientData((list) =>
      list.map((cli) => ({
        ...cli,
        project_info: (cli.project_info || []).map((p) =>
          p.id === projectId ? { ...p, status: newStatus } : p
        ),
      }))
    );

    try {
      // Matches the pattern used elsewhere: <resource>/update/<name>/<id>/
      await api.patch(`customer/update/project/${projectId}/`, {
        status: newStatus,
      });
      toast.success("Status updated.");
    } catch (error) {
      setClientData(snapshot);
      toast.error(
        error?.response?.data?.detail || "Could not update status."
      );
    }
  };

  const toggleProject = (id) => {
    setExpandedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  /* ── Render ──────────────────────────────────── */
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
              Clients
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              Manage clients, their projects, scopes, and payment history.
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
                placeholder="Search clients…"
                className="w-56 rounded-xl border border-neutral-200 bg-white py-2.5 pl-9 pr-9 text-sm text-neutral-800 shadow-sm outline-none transition placeholder:text-neutral-400 focus:border-red-300 focus:ring-2 focus:ring-red-500/20"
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
              onClick={() => setClientModal({ open: true })}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
            >
              <Plus className="h-4 w-4" />
              Add client
            </button>
          </div>
        </header>

        {/* Body */}
        <section className="mt-8">
          {isFetching ? (
            <div className="flex items-center justify-center py-24">
              <span className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-red-600" />
            </div>
          ) : clientData.length === 0 ? (
            <div className="mx-auto max-w-md rounded-2xl border border-neutral-200 bg-white p-10 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
                <User2 className="h-6 w-6" />
              </div>
              <h2 className="mt-5 text-lg font-bold text-neutral-900">
                No clients yet
              </h2>
              <p className="mt-1.5 text-sm text-neutral-500">
                Add your first client to start creating projects and invoices.
              </p>
              <button
                type="button"
                onClick={() => setClientModal({ open: true })}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700"
              >
                <Plus className="h-4 w-4" />
                Create client
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="mx-auto max-w-md rounded-2xl border border-neutral-200 bg-white p-10 text-center shadow-sm">
              <h2 className="text-base font-semibold text-neutral-900">
                No clients match “{query}”
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Try a different name, email, phone, or company.
              </p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-4 text-sm font-semibold text-red-600 hover:text-red-700"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {filtered.map((cli) => {
                const info = cli.customer_info || {};
                const projects = cli.project_info || [];

                return (
                  <article
                    key={info.id}
                    className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:border-neutral-300 hover:shadow-md"
                  >
                    {/* ── Client header ── */}
                    <div className="flex items-start justify-between gap-4 border-b border-neutral-100 p-5">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-sm font-bold text-white shadow-sm shadow-red-600/25">
                          {initials(info.client_name)}
                        </div>
                        <div className="min-w-0">
                          <h2 className="truncate text-base font-bold text-neutral-900">
                            {info.client_name || "Unnamed client"}
                          </h2>
                          <p className="mt-0.5 truncate text-xs text-neutral-500">
                            {info.client_company && (
                              <>
                                <Building2 className="mr-1 inline h-3 w-3" />
                                {info.client_company}
                                <span className="mx-1.5 text-neutral-300">
                                  ·
                                </span>
                              </>
                            )}
                            Served by{" "}
                            <span className="font-medium text-neutral-700">
                              {info.serving_company || "—"}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <IconButton
                          title="Edit client"
                          onClick={handleEditClient}
                        >
                          <Pencil className="h-4 w-4" />
                        </IconButton>
                        <IconButton
                          title="Delete client"
                          variant="danger"
                          disabled={deletingId === info.id}
                          onClick={() => handleDeleteClient(info.id)}
                        >
                          {deletingId === info.id ? (
                            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-neutral-300 border-t-red-600" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </IconButton>
                      </div>
                    </div>

                    {/* ── Two-column body ── */}
                    <div className="grid grid-cols-1 lg:grid-cols-[minmax(280px,340px)_1fr]">
                      {/* Client info */}
                      <aside className="space-y-4 border-b border-neutral-100 p-5 lg:border-b-0 lg:border-r">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                          Contact
                        </p>

                        <InfoRow icon={Mail} label="Email" href={info.client_email ? `mailto:${info.client_email}` : undefined}>
                          {info.client_email}
                        </InfoRow>
                        <InfoRow icon={Phone} label="Phone" href={info.client_phone ? `tel:${info.client_phone}` : undefined}>
                          {info.client_phone}
                        </InfoRow>
                        <InfoRow icon={MapPin} label="Address">
                          {info.client_address}
                        </InfoRow>
                        <InfoRow icon={Hash} label="TIN number">
                          {info.client_tin}
                        </InfoRow>
                        <InfoRow icon={Clock} label="Added on">
                          {fmtDateTime(info.created_at)}
                        </InfoRow>
                      </aside>

                      {/* Projects */}
                      <section className="p-5">
                        <SectionHeader
                          icon={FolderPlus}
                          title="Projects"
                          count={projects.length}
                          action={
                            <button
                              type="button"
                              onClick={() =>
                                setProjectModal({
                                  open: true,
                                  customerId: info.id,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold text-neutral-700 transition hover:border-red-300 hover:text-red-600"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Add project
                            </button>
                          }
                        />

                        {projects.length === 0 ? (
                          <div className="mt-4 rounded-xl border border-dashed border-neutral-200 bg-neutral-50/60 p-6 text-center">
                            <p className="text-sm font-medium text-neutral-700">
                              {info.client_name} has no projects yet
                            </p>
                            <p className="mt-1 text-xs text-neutral-500">
                              Create the first project to start tracking scopes and
                              payments.
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setProjectModal({
                                  open: true,
                                  customerId: info.id,
                                })
                              }
                              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Create project
                            </button>
                          </div>
                        ) : (
                          <div className="mt-3 space-y-3">
                            {projects.map((proj) => {
                              const open = expandedProjects.has(proj.id);
                              const scopes = proj.project_scope_info || [];
                              const payments = proj.payment_history || [];

                              return (
                                <div
                                  key={proj.id}
                                  className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm"
                                >
                                  {/* Project header */}
                                  <div className="flex items-start gap-2 p-4">
                                    <button
                                      type="button"
                                      onClick={() => toggleProject(proj.id)}
                                      aria-label={open ? "Collapse" : "Expand"}
                                      className="mt-0.5 shrink-0 rounded-md p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
                                    >
                                      <ChevronDown
                                        className={`h-4 w-4 transition-transform ${
                                          open ? "rotate-180" : ""
                                        }`}
                                      />
                                    </button>

                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] font-semibold text-neutral-600">
                                          #{proj.project_code}
                                        </span>
                                        <span
                                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-inset ${
                                            PROJECT_STATUS_STYLES[proj.status] ||
                                            "bg-neutral-100 text-neutral-600 ring-neutral-500/20"
                                          }`}
                                        >
                                          {PROJECT_STATUS_OPTIONS.find(
                                            (s) => s.value === proj.status
                                          )?.label ?? proj.status}
                                        </span>
                                      </div>
                                      <h3 className="mt-1 truncate text-sm font-bold text-neutral-900">
                                        {proj.project_title}
                                      </h3>
                                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500">
                                        <span className="inline-flex items-center gap-1">
                                          <Calendar className="h-3 w-3" />
                                          {fmtDate(proj.start_date)} →{" "}
                                          {fmtDate(proj.due_date)}
                                        </span>
                                        <span className="text-neutral-300">
                                          ·
                                        </span>
                                        <span className="inline-flex items-center gap-1 font-semibold text-neutral-700">
                                          <Banknote className="h-3 w-3" />
                                          {fmtMoney(
                                            proj.project_cost,
                                            proj.project_cost_currency
                                          )}
                                        </span>
                                      </p>
                                      {proj.project_description && (
                                        <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                                          {proj.project_description}
                                        </p>
                                      )}
                                    </div>

                                    {/* Status changer */}
                                    <select
                                      value={proj.status}
                                      onChange={(e) =>
                                        handleStatusChange(proj.id, e.target.value)
                                      }
                                      onClick={(e) => e.stopPropagation()}
                                      aria-label="Change project status"
                                      className="shrink-0 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-[11px] font-semibold text-neutral-700 outline-none transition hover:border-neutral-300 focus:border-red-300 focus:ring-2 focus:ring-red-500/20"
                                    >
                                      {PROJECT_STATUS_OPTIONS.map((s) => (
                                        <option key={s.value} value={s.value}>
                                          {s.label}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  {/* Expanded body */}
                                  {open && (
                                    <div className="border-t border-neutral-100">
                                      {/* Scopes */}
                                      <div className="space-y-2 p-4">
                                        <SectionHeader
                                          icon={Layers}
                                          title="Scopes"
                                          count={scopes.length}
                                          action={
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setScopeModal({
                                                  open: true,
                                                  projectId: proj.id,
                                                  currency:
                                                    proj.project_cost_currency,
                                                })
                                              }
                                              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold text-neutral-700 transition hover:border-red-300 hover:text-red-600"
                                            >
                                              <Plus className="h-3.5 w-3.5" />
                                              Add scope
                                            </button>
                                          }
                                        />

                                        {scopes.length === 0 ? (
                                          <p className="rounded-lg border border-dashed border-neutral-200 bg-neutral-50/60 px-3 py-2.5 text-xs text-neutral-500">
                                            No scopes yet — break the project into
                                            billable items.
                                          </p>
                                        ) : (
                                          <ul className="space-y-1.5">
                                            {scopes.map((scope) => (
                                              <li
                                                key={scope.id}
                                                className="flex items-start gap-2.5 rounded-lg border border-neutral-100 bg-neutral-50/60 px-3 py-2"
                                              >
                                                <span
                                                  className={`mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                                                    scope.is_completed
                                                      ? "bg-emerald-500"
                                                      : "bg-amber-400"
                                                  }`}
                                                />
                                                <div className="min-w-0 flex-1">
                                                  <div className="flex items-center justify-between gap-2">
                                                    <p className="truncate text-sm font-semibold text-neutral-900">
                                                      {scope.title}
                                                    </p>
                                                  </div>
                                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-neutral-500">
                                                    <span
                                                      className={
                                                        scope.is_completed
                                                          ? "font-medium text-emerald-600"
                                                          : "font-medium text-amber-600"
                                                      }
                                                    >
                                                      {scope.is_completed
                                                        ? "Completed"
                                                        : "In progress"}
                                                    </span>
                                                    <span className="text-neutral-300">
                                                      ·
                                                    </span>
                                                    <span>
                                                      Added{" "}
                                                      {fmtDate(scope.created_at)}
                                                    </span>
                                                  </div>
                                                  {scope.description && (
                                                    <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                                                      {scope.description}
                                                    </p>
                                                  )}
                                                </div>
                                              </li>
                                            ))}
                                          </ul>
                                        )}
                                      </div>

                                      {/* Payments */}
                                      <div className="space-y-2 border-t border-neutral-100 p-4">
                                        <SectionHeader
                                          icon={Receipt}
                                          title="Payments"
                                          count={payments.length}
                                          action={
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setPaymentModal({
                                                  open: true,
                                                  projectId: proj.id,
                                                })
                                              }
                                              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold text-neutral-700 transition hover:border-red-300 hover:text-red-600"
                                            >
                                              <Plus className="h-3.5 w-3.5" />
                                              Record payment
                                            </button>
                                          }
                                        />

                                        {payments.length === 0 ? (
                                          <p className="rounded-lg border border-dashed border-neutral-200 bg-neutral-50/60 px-3 py-2.5 text-xs text-neutral-500">
                                            No payments recorded for this project
                                            yet.
                                          </p>
                                        ) : (

  <ul className="space-y-3">
  {payments.map((pay) => {
    const isConfirmed = Boolean(pay.confirmed_by);
    return (
      <li
        key={pay.id}
        className={`group relative overflow-hidden rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
          isConfirmed
            ? "border-red-100 bg-white shadow-sm hover:border-red-200"
            : "border-neutral-200/80 bg-neutral-50/50 hover:border-neutral-300 hover:bg-white"
        }`}
      >
        {/* Brand Left Accent Bar */}
        <span
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 w-1.5 transition-colors duration-200 ${
            isConfirmed ? "bg-red-600" : "bg-neutral-300"
          }`}
        />

        <div className="flex items-start gap-3.5 p-4 pl-5">
          {/* Main Icon Badge */}
          <div
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-xs transition-transform duration-200 group-hover:scale-105 ${
              isConfirmed
                ? "bg-red-600 text-white ring-4 ring-red-50"
                : "bg-neutral-100 text-neutral-500 ring-4 ring-neutral-50"
            }`}
          >
            <Banknote className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1">
            {/* Top Row: Title + Amount */}
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
              <div>
                <h4 className="truncate text-sm font-bold text-neutral-900">
                  {pay.paid_on || "Payment"}
                </h4>
                
                {/* Payment Method Sub-header */}
                <div className="mt-0.5 flex items-center gap-1.5 text-neutral-500">
                  <Wallet2Icon className="h-3.5 w-3.5 text-red-600" />
                  <span className="text-xs font-medium uppercase tracking-wider text-neutral-600">
                    {pay.payment_method}
                  </span>
                </div>
              </div>

              {/* Amount Display */}
              <div className="text-right">
                <p className="whitespace-nowrap text-base font-extrabold tabular-nums tracking-tight text-neutral-900">
                  {fmtMoney(pay.amount_paid, pay.currency)}
                </p>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  {pay.currency}
                </span>
              </div>
            </div>

            {/* Meta Chips Row */}
            <div className=" flex flex-wrap items-center gap-1.5">
              {/* Status Pill */}
              {isConfirmed ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-700 ring-1 ring-inset ring-red-600/20">
                  <CheckCircle2 className="h-3 w-3 text-red-600" />
                  Confirmed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
                  <Clock className="h-3 w-3 text-amber-600" />
                  Pending
                </span>
              )}

              {/* Date Pill */}
              <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-600">
                <CalendarDays className="h-3 w-3 text-neutral-400" />
                {fmtDate(pay.paid_at)}
              </span>

              {/* Ref Number Pill */}
              {pay.reference_number && (
                <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-600">
                  <Hash className="h-3 w-3 text-neutral-400" />
                  {pay.reference_number}
                </span>
              )}
            </div>

            {/* Footer Row: Confirmed User & Invoice CTA */}
            {(pay.confirmed_by || pay.invoice) && (
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-2.5">
                {pay.confirmed_by ? (
                  <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-red-100 text-red-600">
                      <UserCheck className="h-2.5 w-2.5" />
                    </span>
                    Confirmed by{" "}
                    <span className="font-semibold text-neutral-800">
                      {pay.confirmed_by}
                    </span>
                  </span>
                ) : (
                  <span />
                )}

                {pay.invoice && (
                  <a
                    href={`/invoices/${pay.view_invoice_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-red-700 active:bg-red-800"
                  >
                    <Link2 className="h-3 w-3" />
                    Invoice #{pay.invoice}
                    <ArrowUpRight className="h-3 w-3 opacity-80" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </li>
    );
  })}
</ul>



                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* ── Modals ──────────────────────────────── */}
      <AddCustomerInfoPopup
        isOpen={clientModal.open}
        onClose={() => setClientModal({ open: false })}
        onSuccess={() => fetchClientData()}
      />

      <AddProjectInfoPopup
        isOpen={projectModal.open}
        defaultCustomerId={projectModal.customerId}
        onClose={() => setProjectModal({ open: false, customerId: null })}
        onSuccess={() => fetchClientData()}
      />

      <AddProjectScopeInfoPopup
        isOpen={scopeModal.open}
        defaultProjectId={scopeModal.projectId}
        defaultCurrency={scopeModal.currency}
        onClose={() =>
          setScopeModal({ open: false, projectId: null, currency: null })
        }
        onSuccess={() => fetchClientData()}
      />

      <AddProjectPaymentHistoryPopup
        isOpen={paymentModal.open}
        defaultProjectId={paymentModal.projectId}
        onClose={() => setPaymentModal({ open: false, projectId: null })}
        onSuccess={() => fetchClientData()}
      />
    </div>
  );
}