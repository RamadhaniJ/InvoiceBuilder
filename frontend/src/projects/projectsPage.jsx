// pages/ProjectPage.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import api from "../apis/apisPage";
import {
  ArrowRight,
  Building2,
  Calendar,
  Coins,
  Edit2,
  FileText,
  FolderPlus,
  Mail,
  Phone,
  Plus,
  Trash2,
  User,
  User2,
  X,
  Loader2,
  CheckCircle2,
  Circle,
} from "lucide-react";

/* ══════════════════════════════════════════════════════════
   Constants
   ══════════════════════════════════════════════════════════ */

const CURRENCIES = [
  { code: "TZS", label: "TZS — Tanzanian Shilling" },
  { code: "USD", label: "USD — US Dollar" },
  { code: "EUR", label: "EUR — Euro" },
  { code: "GBP", label: "GBP — British Pound" },
  { code: "KES", label: "KES — Kenyan Shilling" },
  { code: "UGX", label: "UGX — Ugandan Shilling" },
];

const STATUSES = [
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

// Backend returns display label via get_status_display()
const DISPLAY_TO_CODE = {
  Pending: "PENDING",
  "In Progress": "IN_PROGRESS",
  Completed: "COMPLETED",
  Cancelled: "CANCELLED",
};

const STATUS_STYLES = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-600/20",
  IN_PROGRESS: "bg-blue-50 text-blue-700 ring-blue-600/20",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  CANCELLED: "bg-neutral-100 text-neutral-600 ring-neutral-500/20",
};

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

const todayISO = () => new Date().toISOString().slice(0, 10);

const formatDate = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatCost = (amount, currency) => {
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

const EMPTY_PROJECT_FORM = {
  title: "",
  client: "",
  start_date: "",
  due_date: "",
  description: "",
  cost: "",
  currency: "TZS",
};

/* ══════════════════════════════════════════════════════════
   Main Page
   ══════════════════════════════════════════════════════════ */

export default function ProjectPage() {
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [isLoadingClients, setIsLoadingClients] = useState(false);

  // Project modal
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [projectForm, setProjectForm] = useState(EMPTY_PROJECT_FORM);
  const [projectErrors, setProjectErrors] = useState({});
  const [projectSubmitting, setProjectSubmitting] = useState(false);

  // Delete project
  const [deleteProjectTarget, setDeleteProjectTarget] = useState(null);
  const [deletingProject, setDeletingProject] = useState(false);

  // Scope modal
  const [scopeModalOpen, setScopeModalOpen] = useState(false);
  const [scopeProjectId, setScopeProjectId] = useState(null);
  const [editingScope, setEditingScope] = useState(null);
  const [scopeForm, setScopeForm] = useState({ scope_name: "" });
  const [scopeErrors, setScopeErrors] = useState({});
  const [scopeSubmitting, setScopeSubmitting] = useState(false);

  // Delete scope
  const [deleteScopeTarget, setDeleteScopeTarget] = useState(null);
  const [deletingScope, setDeletingScope] = useState(false);

  /* ── Fetch projects ───────────────────────────────────── */
  const fetchProjects = async () => {
    setIsFetching(true);
    try {
      const resp = await api.get("projects/list/project-data/");
      setProjects(resp.data || []);
    } catch (error) {
      toast.error(
        error?.response?.data?.detail || "Could not load your projects."
      );
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  /* ── Fetch clients (for dropdown) ─────────────────────── */
  const fetchClients = async () => {
    if (clients.length > 0) return; // cached
    setIsLoadingClients(true);
    try {
      const resp = await api.get("projects/short/clients/list/");
      setClients(resp.data || []);
    } catch (error) {
      toast.error(
        error?.response?.data?.detail || "Could not load your clients."
      );
    } finally {
      setIsLoadingClients(false);
    }
  };

  /* ── Project form handlers ────────────────────────────── */
  const updateProjectField = (key) => (e) => {
    const value = e.target.value;
    setProjectForm((prev) => ({ ...prev, [key]: value }));
    setProjectErrors((prev) =>
      prev[key] ? { ...prev, [key]: undefined } : prev
    );
  };

  const openAddProject = async () => {
    setEditingProject(null);
    setProjectForm(EMPTY_PROJECT_FORM);
    setProjectErrors({});
    setProjectModalOpen(true);
    await fetchClients();
  };

  const openEditProject = async (project) => {
    setEditingProject(project);
    setProjectForm({
      title: project.title || "",
      client: project.client || "",
      start_date: project.start_date || "",
      due_date: project.due_date || "",
      description: project.description || "",
      cost: project.cost ? String(project.cost) : "",
      currency: project.currency || "TZS",
    });
    setProjectErrors({});
    setProjectModalOpen(true);
    await fetchClients();
  };

  const closeProjectModal = () => {
    if (projectSubmitting) return;
    setProjectModalOpen(false);
    setEditingProject(null);
  };

  const validateProject = () => {
    const next = {};
    if (!projectForm.title.trim()) next.title = "Project title is required.";
    if (!projectForm.client) next.client = "Select a client.";
    if (!projectForm.start_date) next.start_date = "Start date is required.";
    if (!projectForm.due_date) {
      next.due_date = "Due date is required.";
    } else if (
      projectForm.start_date &&
      projectForm.due_date < projectForm.start_date
    ) {
      next.due_date = "Due date must be on or after the start date.";
    }
    const costNumber = Number(projectForm.cost);
    if (projectForm.cost === "" || Number.isNaN(costNumber)) {
      next.cost = "Enter a valid project cost.";
    } else if (costNumber <= 0) {
      next.cost = "Cost must be greater than zero.";
    }
    setProjectErrors(next);
    return Object.keys(next).length === 0;
  };

  const submitProject = async (e) => {
    e.preventDefault();
    if (projectSubmitting) return;
    if (!validateProject()) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setProjectSubmitting(true);
    try {
      const payload = {
        client: projectForm.client,
        title: projectForm.title.trim(),
        start_date: projectForm.start_date,
        due_date: projectForm.due_date,
        description: projectForm.description.trim(),
        cost: Number(projectForm.cost),
        currency: projectForm.currency,
      };

      if (editingProject) {
        await api.patch(
          `projects/update/delete/project/${editingProject.id}/`,
          payload
        );
        toast.success("Project updated.");
      } else {
        await api.post("projects/create/project/", payload);
        toast.success("Project created.");
      }

      setProjectModalOpen(false);
      setEditingProject(null);
      await fetchProjects();
    } catch (error) {
      showApiErrors(error);
    } finally {
      setProjectSubmitting(false);
    }
  };

  /* ── Delete project ───────────────────────────────────── */
  const confirmDeleteProject = async () => {
    if (!deleteProjectTarget || deletingProject) return;
    setDeletingProject(true);
    try {
      await api.delete(
        `projects/update/delete/project/${deleteProjectTarget.id}/`
      );
      toast.success("Project deleted.");
      setDeleteProjectTarget(null);
      await fetchProjects();
    } catch {
      toast.error("Could not delete project.");
    } finally {
      setDeletingProject(false);
    }
  };

  /* ── Toggle status ────────────────────────────────────── */
  const toggleStatus = async (projectId, newStatusCode) => {
    if (!newStatusCode) return;
    try {
      const resp = await api.post("projects/toggle/status/project/", {
        project_id: projectId,
        status: newStatusCode, // ← backend expects "status", not "status_data"
      });
      toast.success(resp.data?.message || "Status updated.");
      await fetchProjects();
    } catch (error) {
      showApiErrors(error);
    }
  };

  /* ── Scope handlers ───────────────────────────────────── */
  const openAddScope = (projectId) => {
    setScopeProjectId(projectId);
    setEditingScope(null);
    setScopeForm({ scope_name: "" });
    setScopeErrors({});
    setScopeModalOpen(true);
  };

  const openEditScope = (projectId, scope) => {
    setScopeProjectId(projectId);
    setEditingScope(scope);
    setScopeForm({ scope_name: scope.scope_name || "" });
    setScopeErrors({});
    setScopeModalOpen(true);
  };

  const closeScopeModal = () => {
    if (scopeSubmitting) return;
    setScopeModalOpen(false);
    setEditingScope(null);
    setScopeProjectId(null);
  };

  const validateScope = () => {
    const next = {};
    if (!scopeForm.scope_name.trim())
      next.scope_name = "Scope name is required.";
    setScopeErrors(next);
    return Object.keys(next).length === 0;
  };

  const submitScope = async (e) => {
    e.preventDefault();
    if (scopeSubmitting) return;
    if (!validateScope()) return;

    setScopeSubmitting(true);
    try {
      const payload = {
        scope_name: scopeForm.scope_name.trim(),
        project: scopeProjectId, // ← backend expects "project" (FK)
      };

      if (editingScope) {
        await api.patch(
          `projects/update/delete/scopes/${editingScope.id}/`,
          payload
        );
        toast.success("Scope updated.");
      } else {
        await api.post("projects/create/scopes/", payload);
        toast.success("Scope added.");
      }

      setScopeModalOpen(false);
      setEditingScope(null);
      setScopeProjectId(null);
      await fetchProjects();
    } catch (error) {
      showApiErrors(error);
    } finally {
      setScopeSubmitting(false);
    }
  };

  const confirmDeleteScope = async () => {
    if (!deleteScopeTarget || deletingScope) return;
    setDeletingScope(true);
    try {
      await api.delete(
        `projects/update/delete/scopes/${deleteScopeTarget.id}/`
      );
      toast.success("Scope deleted.");
      setDeleteScopeTarget(null);
      await fetchProjects();
    } catch {
      toast.error("Could not delete scope.");
    } finally {
      setDeletingScope(false);
    }
  };

  /* ── Shared error formatter ───────────────────────────── */
  function showApiErrors(error) {
    const data = error?.response?.data;
    if (!data) {
      toast.error("Network error. Please try again.");
      return;
    }
    if (typeof data === "string") {
      toast.error(data);
      return;
    }
    if (Array.isArray(data)) {
      data.forEach((m) => toast.error(String(m)));
      return;
    }
    if (typeof data === "object") {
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
  }

  /* ── Escape key + scroll lock for modals ──────────────── */
  useEffect(() => {
    const anyOpen =
      projectModalOpen || scopeModalOpen || deleteProjectTarget || deleteScopeTarget;
    if (!anyOpen) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (projectModalOpen && !projectSubmitting) closeProjectModal();
      if (scopeModalOpen && !scopeSubmitting) closeScopeModal();
      if (deleteProjectTarget && !deletingProject) setDeleteProjectTarget(null);
      if (deleteScopeTarget && !deletingScope) setDeleteScopeTarget(null);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [
    projectModalOpen,
    scopeModalOpen,
    deleteProjectTarget,
    deleteScopeTarget,
    projectSubmitting,
    scopeSubmitting,
    deletingProject,
    deletingScope,
  ]);

  /* ── Loading screen ───────────────────────────────────── */
  if (isFetching) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <div className="flex flex-col items-center gap-3 text-neutral-500">
          <Loader2 className="h-8 w-8 animate-spin text-red-600" />
          <p className="text-sm">Loading projects…</p>
        </div>
      </div>
    );
  }

  /* ── Render ───────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
              Projects
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              {projects.length === 0
                ? "Create your first project to get started."
                : `${projects.length} project${projects.length === 1 ? "" : "s"} in your directory.`}
            </p>
          </div>
          <button
            type="button"
            onClick={openAddProject}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            New project
          </button>
        </header>

        {/* Empty state */}
        {projects.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-neutral-200 bg-white px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <FolderPlus className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-neutral-900">
              No projects yet
            </h2>
            <p className="mt-1 max-w-sm text-sm text-neutral-500">
              Start by creating a project — you'll be able to track progress,
              add scopes, and manage payment.
            </p>
            <button
              type="button"
              onClick={openAddProject}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700"
            >
              <Plus className="h-4 w-4" />
              Create your first project
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {projects.map((proj) => {
              const statusCode =
                DISPLAY_TO_CODE[proj.status] || proj.status || "PENDING";
              const scopes = proj.project_scope || [];
              const completedScopes = scopes.filter((s) => s.is_completed).length;
              const progress =
                scopes.length > 0
                  ? Math.round((completedScopes / scopes.length) * 100)
                  : 0;

              return (
                <article
                  key={proj.id}
                  className="group rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:border-red-200 hover:shadow-md"
                >
                  {/* Card header */}
                  <div className="flex flex-col gap-4 border-b border-neutral-100 px-6 py-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                            STATUS_STYLES[statusCode] || STATUS_STYLES.PENDING
                          }`}
                        >
                          {proj.status || "Pending"}
                        </span>
                        <span className="text-xs text-neutral-400">
                          Created {formatDate(proj.created_at)}
                        </span>
                      </div>
                      <h2 className="mt-2 truncate text-lg font-bold text-neutral-900">
                        {proj.title}
                      </h2>
                      {proj.description && (
                        <p className="mt-1 line-clamp-2 text-sm text-neutral-500">
                          {proj.description}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {/* Status selector */}
                      <select
                        value={statusCode}
                        onChange={(e) => toggleStatus(proj.id, e.target.value)}
                        className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 shadow-sm outline-none transition hover:bg-neutral-50 focus:border-red-400 focus:ring-2 focus:ring-red-500/20"
                        aria-label="Change status"
                      >
                        {STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => openEditProject(proj)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                        aria-label="Edit project"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteProjectTarget(proj)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                        aria-label="Delete project"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Client + cost + dates grid */}
                  <div className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                        <User2 className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                          Client
                        </p>
                        <p className="mt-0.5 truncate text-sm font-semibold text-neutral-900">
                          {proj.client_name || "—"}
                        </p>
                        {proj.client_company && (
                          <p className="truncate text-xs text-neutral-500">
                            {proj.client_company}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                        <Calendar className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                          Timeline
                        </p>
                        <div className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-neutral-900">
                          <span>{formatDate(proj.start_date)}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-neutral-400" />
                          <span>{formatDate(proj.due_date)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                        <Coins className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                          Cost
                        </p>
                        <p className="mt-0.5 text-base font-bold text-neutral-900">
                          {formatCost(proj.cost, proj.currency)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Client contact strip */}
                  {(proj.client_email || proj.client_phone) && (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-neutral-100 px-6 py-3 text-xs text-neutral-500">
                      {proj.client_email && (
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-neutral-400" />
                          {proj.client_email}
                        </span>
                      )}
                      {proj.client_phone && (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-neutral-400" />
                          {proj.client_phone}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Scopes section */}
                  <div className="border-t border-neutral-100 px-6 py-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-900">
                          Project scopes
                        </h3>
                        {scopes.length > 0 && (
                          <p className="mt-0.5 text-xs text-neutral-500">
                            {completedScopes} of {scopes.length} completed ·{" "}
                            {progress}%
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => openAddScope(proj.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add scope
                      </button>
                    </div>

                    {scopes.length === 0 ? (
                      <div className="mt-4 rounded-xl border-2 border-dashed border-neutral-200 px-4 py-6 text-center text-sm text-neutral-500">
                        No scopes yet — break this project into smaller tasks.
                      </div>
                    ) : (
                      <ul className="mt-3 divide-y divide-neutral-100">
                        {scopes.map((scp) => (
                          <li
                            key={scp.id}
                            className="group flex items-center gap-3 py-2.5"
                          >
                            <span className="text-neutral-300">
                              {scp.is_completed ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                              ) : (
                                <Circle className="h-4 w-4" />
                              )}
                            </span>
                            <span
                              className={`flex-1 truncate text-sm ${
                                scp.is_completed
                                  ? "text-neutral-400 line-through"
                                  : "text-neutral-800"
                              }`}
                            >
                              {scp.scope_name}
                            </span>
                            <span className="hidden text-xs text-neutral-400 sm:inline">
                              {formatDate(scp.created_at)}
                            </span>
                            <div className="flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
                              <button
                                type="button"
                                onClick={() => openEditScope(proj.id, scp)}
                                className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                                aria-label="Edit scope"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteScopeTarget(scp)}
                                className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                                aria-label="Delete scope"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* ═════════ Project Modal ═════════ */}
      {projectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <div
            className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
            onClick={closeProjectModal}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
                  <FolderPlus className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-neutral-900">
                    {editingProject ? "Edit project" : "New project"}
                  </h2>
                  <p className="mt-0.5 text-sm text-neutral-500">
                    {editingProject
                      ? "Update this project's details."
                      : "Set up a new project to start tracking work."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeProjectModal}
                disabled={projectSubmitting}
                aria-label="Close"
                className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={submitProject}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-6">
                {isLoadingClients ? (
                  <div className="flex items-center justify-center rounded-xl border border-dashed border-neutral-200 bg-neutral-50/60 py-10">
                    <Loader2 className="h-6 w-6 animate-spin text-red-600" />
                  </div>
                ) : clients.length === 0 ? (
                  <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-red-600 ring-1 ring-inset ring-red-600/10">
                      <User className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-red-900">
                      No clients yet
                    </p>
                    <p className="mt-1 text-xs text-red-700/90">
                      Add a client first, then create projects for them.
                    </p>
                  </div>
                ) : (
                  <>
                    <Field
                      label="Client"
                      required
                      error={projectErrors.client}
                    >
                      <select
                        value={projectForm.client}
                        onChange={updateProjectField("client")}
                        className={`${fieldClass(projectErrors.client)} appearance-none pr-9`}
                      >
                        <option value="">Select a client…</option>
                        {clients.map((cli) => (
                          <option key={cli.id} value={cli.id}>
                            {cli.full_name}
                            {cli.company_name ? ` — ${cli.company_name}` : ""}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field
                      label="Project title"
                      required
                      error={projectErrors.title}
                    >
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                          <FileText className="h-4 w-4" />
                        </span>
                        <input
                          value={projectForm.title}
                          onChange={updateProjectField("title")}
                          placeholder="Website redesign"
                          className={`${fieldClass(projectErrors.title)} pl-9`}
                          autoComplete="off"
                        />
                      </div>
                    </Field>

                    <Field label="Description" error={projectErrors.description}>
                      <textarea
                        rows={2}
                        value={projectForm.description}
                        onChange={updateProjectField("description")}
                        placeholder="What is this project about?"
                        className={`${fieldClass(projectErrors.description)} resize-none`}
                      />
                    </Field>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field
                        label="Start date"
                        required
                        error={projectErrors.start_date}
                      >
                        <div className="relative">
                          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                            <Calendar className="h-4 w-4" />
                          </span>
                          <input
                            type="date"
                            value={projectForm.start_date}
                            onChange={updateProjectField("start_date")}
                            max={projectForm.due_date || undefined}
                            className={`${fieldClass(projectErrors.start_date)} pl-9`}
                          />
                        </div>
                      </Field>

                      <Field
                        label="Due date"
                        required
                        error={projectErrors.due_date}
                      >
                        <div className="relative">
                          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                            <Calendar className="h-4 w-4" />
                          </span>
                          <input
                            type="date"
                            value={projectForm.due_date}
                            onChange={updateProjectField("due_date")}
                            min={projectForm.start_date || todayISO()}
                            className={`${fieldClass(projectErrors.due_date)} pl-9`}
                          />
                        </div>
                      </Field>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <Field
                        label="Cost"
                        required
                        error={projectErrors.cost}
                        className="sm:col-span-2"
                      >
                        <div className="relative">
                          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                            <Coins className="h-4 w-4" />
                          </span>
                          <input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            value={projectForm.cost}
                            onChange={updateProjectField("cost")}
                            placeholder="1500000"
                            className={`${fieldClass(projectErrors.cost)} pl-9`}
                          />
                        </div>
                      </Field>

                      <Field label="Currency" required>
                        <select
                          value={projectForm.currency}
                          onChange={updateProjectField("currency")}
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
                  </>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-neutral-100 bg-neutral-50/70 px-6 py-4">
                <button
                  type="button"
                  onClick={closeProjectModal}
                  disabled={projectSubmitting}
                  className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    projectSubmitting || isLoadingClients || clients.length === 0
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {projectSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving…
                    </>
                  ) : editingProject ? (
                    "Save changes"
                  ) : (
                    "Create project"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════════ Scope Modal ═════════ */}
      {scopeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <div
            className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
            onClick={closeScopeModal}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-md overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-neutral-900">
                  {editingScope ? "Edit scope" : "Add scope"}
                </h3>
                <p className="mt-0.5 text-sm text-neutral-500">
                  Break the project into smaller tasks.
                </p>
              </div>
              <button
                type="button"
                onClick={closeScopeModal}
                disabled={scopeSubmitting}
                aria-label="Close"
                className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitScope} className="px-6 py-5">
              <Field
                label="Scope name"
                required
                error={scopeErrors.scope_name}
                hint="e.g. Design homepage, Write copy"
              >
                <input
                  autoFocus
                  value={scopeForm.scope_name}
                  onChange={(e) => {
                    setScopeForm({ scope_name: e.target.value });
                    setScopeErrors((p) =>
                      p.scope_name ? { ...p, scope_name: undefined } : p
                    );
                  }}
                  placeholder="Design homepage"
                  className={fieldClass(scopeErrors.scope_name)}
                />
              </Field>

              <div className="mt-6 flex items-center justify-end gap-3 border-t border-neutral-100 pt-5">
                <button
                  type="button"
                  onClick={closeScopeModal}
                  disabled={scopeSubmitting}
                  className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={scopeSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 disabled:opacity-70"
                >
                  {scopeSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving…
                    </>
                  ) : editingScope ? (
                    "Save changes"
                  ) : (
                    "Add scope"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════════ Delete Project Modal ═════════ */}
      {deleteProjectTarget && (
        <DeleteConfirmModal
          title="Delete this project?"
          subtitle={
            <>
              <span className="font-semibold text-neutral-700">
                {deleteProjectTarget.title}
              </span>{" "}
              and all its scopes will be permanently removed.
            </>
          }
          submitting={deletingProject}
          onCancel={() => !deletingProject && setDeleteProjectTarget(null)}
          onConfirm={confirmDeleteProject}
        />
      )}

      {/* ═════════ Delete Scope Modal ═════════ */}
      {deleteScopeTarget && (
        <DeleteConfirmModal
          title="Delete this scope?"
          subtitle={
            <>
              <span className="font-semibold text-neutral-700">
                {deleteScopeTarget.scope_name}
              </span>{" "}
              will be removed.
            </>
          }
          submitting={deletingScope}
          onCancel={() => !deletingScope && setDeleteScopeTarget(null)}
          onConfirm={confirmDeleteScope}
        />
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   Delete confirm modal (shared)
   ══════════════════════════════════════════════════════════ */

function DeleteConfirmModal({ title, subtitle, submitting, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div
        className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-sm overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl">
        <div className="px-6 pb-2 pt-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <Trash2 className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-center text-lg font-bold text-neutral-900">
            {title}
          </h3>
          <p className="mt-1 text-center text-sm text-neutral-500">
            {subtitle}
            <br />
            This action cannot be undone.
          </p>
        </div>
        <div className="flex items-center gap-3 px-6 pb-6 pt-5">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="flex-1 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 disabled:opacity-70"
          >
            {submitting ? (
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
  );
}