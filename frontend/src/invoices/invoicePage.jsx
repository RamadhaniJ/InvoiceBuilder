// pages/InvoicePage.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import api from "../apis/apisPage";
import {
  Plus, Trash2, X, Loader2, ArrowRight, ArrowLeft,
  Calendar, Coins, Search, Hash, Receipt,
  User2, Building2, CircleDollarSign, DownloadCloud,
  CheckCircle2,
  ChevronDown,
  ChevronUp,

} from "lucide-react";

const uid = () => Math.random().toString(36).slice(2, 10);
const CURRENCIES = ["TZS", "USD", "EUR", "KES", "UGX", "GBP"];

const STATUS_BADGE = {
  PROFORMA_INVOICE: "bg-amber-50 text-amber-700 ring-amber-600/20",
  FULL_INVOICE: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};
const STATUS_LABEL = {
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

const newItem = () => ({ key: uid(), title: "", quantity: "1", unit_price: "" });

const formatMoney = (amount, currency) => {
  if (amount == null || amount === "") return "—";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency", currency: currency || "USD", maximumFractionDigits: 0,
    }).format(Number(amount));
  } catch {
    return `${Number(amount).toLocaleString()} ${currency || ""}`.trim();
  }
};

const formatDate = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
  });
};

// ═══════ Project helpers ═══════
const projectInvoices = (proj) => proj.client_project || proj.invoices || [];
const projectBilled = (proj) => {
  if (proj.total_billed != null) return Number(proj.total_billed);
  return projectInvoices(proj).reduce(
    (s, inv) => s + Number(inv.amount_to_pay || 0), 0
  );
};
const projectRemaining = (proj) => {
  if (proj.remaining_to_bill != null) return Number(proj.remaining_to_bill);
  return Number(proj.cost) - projectBilled(proj);
};

export default function InvoicePage() {
  const [projects, setProjects] = useState([]);
  const [isFetching, setIsFetching] = useState(true);

  /* ── Create invoice modal ─────────────────────────── */
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    project: null, amount_to_pay: "", currency: "TZS",
    invoice_items: [newItem()],
  });
  const [createErrors, setCreateErrors] = useState({});
  const [creating, setCreating] = useState(false);

  /* ── Project autocomplete ─────────────────────────── */
  const [projectQuery, setProjectQuery] = useState("");
  const [projectOptions, setProjectOptions] = useState([]);
  const [projectPickerOpen, setProjectPickerOpen] = useState(false);
  const [projectLoading, setProjectLoading] = useState(false);

  /* ── Add item modal ───────────────────────────────── */
  const [addItemTarget, setAddItemTarget] = useState(null);
  const [addItemForm, setAddItemForm] = useState({ title: "", quantity: "1", unit_price: "" });
  const [addItemErrors, setAddItemErrors] = useState({});
  const [addingItem, setAddingItem] = useState(false);

  /* ── Delete modals ────────────────────────────────── */
  const [deleteInvoiceTarget, setDeleteInvoiceTarget] = useState(null);
  const [deletingInvoice, setDeletingInvoice] = useState(false);
  const [deleteItemTarget, setDeleteItemTarget] = useState(null);
  const [deletingItem, setDeletingItem] = useState(false);

  /* ── Download state ───────────────────────────────── */
  const [downloadingId, setDownloadingId] = useState(null);

  /* ── Auto-generate state (per-invoice) ───────────── */
  const [generatingId, setGeneratingId] = useState(null);

  /* ── Manual-generate state ────────────────────────── */
  const [manualOpen, setManualOpen] = useState(false);
  const [manualTarget, setManualTarget] = useState(null); // { project, sourceInvoice, remaining }
  const [manualForm, setManualForm] = useState({
    amount_to_pay: "", currency: "TZS", invoice_items: [],
  });
  const [manualErrors, setManualErrors] = useState({});
  const [manualSubmitting, setManualSubmitting] = useState(false);

  const [expandedProjects, setExpandedProjects] = useState(new Set());
  const INVOICE_PREVIEW_COUNT = 1;   // ← ongeza hii juu ya component

  /* ── Fetch invoices ───────────────────────────────── */
  const fetchInvoices = async () => {
    setIsFetching(true);
    try {
      const resp = await api.get("invoices/list/invoices-data/");
      setProjects(resp.data || []);
    } catch (error) {
      toast.error(error?.response?.data?.detail || "Could not load invoices.");
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => { fetchInvoices(); }, []);

  /* ── Project search (debounced) ───────────────────── */
  useEffect(() => {
    if (!projectPickerOpen) return;
    const timer = setTimeout(async () => {
      setProjectLoading(true);
      try {
        const resp = await api.get("invoices/min/project-data/", {
          params: { search: projectQuery.trim() },
        });
        setProjectOptions(resp.data || []);
      } catch (err) {
        toast.error(err?.response?.data?.detail || "Could not load projects.");
      } finally {
        setProjectLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [projectQuery, projectPickerOpen]);

  /* ── Body lock + Esc ──────────────────────────────── */
  useEffect(() => {
    const anyOpen = createOpen || addItemTarget || deleteInvoiceTarget ||
                   deleteItemTarget || manualOpen;
    if (!anyOpen) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (createOpen && !creating) closeCreate();
      if (addItemTarget && !addingItem) setAddItemTarget(null);
      if (deleteInvoiceTarget && !deletingInvoice) setDeleteInvoiceTarget(null);
      if (deleteItemTarget && !deletingItem) setDeleteItemTarget(null);
      if (manualOpen && !manualSubmitting) closeManual();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [createOpen, addItemTarget, deleteInvoiceTarget, deleteItemTarget,
      manualOpen, creating, addingItem, deletingInvoice, deletingItem, manualSubmitting]);

  /* ═══════ CREATE invoice ═══════ */
  const openCreate = () => {
    setCreateForm({ project: null, amount_to_pay: "", currency: "TZS", invoice_items: [newItem()] });
    setProjectQuery("");
    setProjectOptions([]);
    setCreateErrors({});
    setCreateOpen(true);
  };
  const closeCreate = () => { if (!creating) setCreateOpen(false); };

  const pickProject = (project) => {
    const remaining = projectRemaining(project);
    setCreateForm((prev) => ({
      ...prev,
      project,
      amount_to_pay: prev.amount_to_pay || String(remaining || project.cost),
      currency: project.currency,
    }));
    setProjectQuery("");
    setProjectPickerOpen(false);
  };

  const updateCreateItem = (idx, field, value) =>
    setCreateForm((prev) => ({
      ...prev,
      invoice_items: prev.invoice_items.map((it, i) =>
        i === idx ? { ...it, [field]: value } : it
      ),
    }));
  const addCreateItem = () =>
    setCreateForm((prev) => ({ ...prev, invoice_items: [...prev.invoice_items, newItem()] }));
  const removeCreateItem = (idx) =>
    setCreateForm((prev) => ({
      ...prev,
      invoice_items: prev.invoice_items.length === 1
        ? prev.invoice_items
        : prev.invoice_items.filter((_, i) => i !== idx),
    }));

  const createComputedTotal = useMemo(
    () => createForm.invoice_items.reduce(
      (s, it) => s + Number(it.quantity || 0) * Number(it.unit_price || 0), 0
    ),
    [createForm.invoice_items]
  );

  const validateCreate = () => {
    const next = {};
    if (!createForm.project) next.project = "Choose a project.";
    const amt = Number(createForm.amount_to_pay);
    if (createForm.amount_to_pay === "" || Number.isNaN(amt)) {
      next.amount_to_pay = "Enter a valid amount.";
    } else if (amt <= 0) {
      next.amount_to_pay = "Amount must be greater than zero.";
    } else if (createForm.project) {
      const remaining = projectRemaining(createForm.project);
      const cap = remaining > 0 ? remaining : Number(createForm.project.cost);
      if (amt > cap) {
        next.amount_to_pay = `Exceeds remaining to bill (${formatMoney(cap, createForm.project.currency)}).`;
      }
    }
    createForm.invoice_items.forEach((it, idx) => {
      if (!it.title.trim()) next[`item_title_${idx}`] = "Title required.";
      if (Number(it.quantity) <= 0) next[`item_qty_${idx}`] = "Qty must be > 0.";
      if (Number(it.unit_price) < 0) next[`item_price_${idx}`] = "Price ≥ 0.";
    });
    setCreateErrors(next);
    return Object.keys(next).length === 0;
  };

  const submitCreate = async (e) => {
    e.preventDefault();
    if (creating) return;
    if (!validateCreate()) return toast.error("Fix the highlighted fields.");
    setCreating(true);
    try {
      const payload = {
        project: createForm.project.id,
        amount_to_pay: Number(createForm.amount_to_pay),
        currency: createForm.currency,
        invoice_items: createForm.invoice_items.map((it, idx) => ({
          title: it.title.trim(),
          quantity: Number(it.quantity),
          unit_price: Number(it.unit_price),
          currency: createForm.currency,
          position: idx,
        })),
      };
      await api.post("invoices/create/invoices/", payload);
      toast.success("Invoice created.");
      setCreateOpen(false);
      await fetchInvoices();
    } catch (error) {
      showApiErrors(error);
    } finally {
      setCreating(false);
    }
  };

  /* ═══════ ADD item (inline) ═══════ */
  const openAddItem = (invoice) => {
    setAddItemTarget(invoice);
    setAddItemForm({ title: "", quantity: "1", unit_price: "" });
    setAddItemErrors({});
  };

  const submitAddItem = async (e) => {
    e.preventDefault();
    if (addingItem) return;
    const next = {};
    if (!addItemForm.title.trim()) next.title = "Title required.";
    if (Number(addItemForm.quantity) <= 0) next.quantity = "Qty > 0.";
    if (Number(addItemForm.unit_price) < 0) next.unit_price = "Price ≥ 0.";
    setAddItemErrors(next);
    if (Object.keys(next).length) return;

    setAddingItem(true);
    try {
      await api.post("invoices/create/items/", {
        invoice: addItemTarget.id,
        title: addItemForm.title.trim(),
        quantity: Number(addItemForm.quantity),
        unit_price: Number(addItemForm.unit_price),
        currency: addItemTarget.currency,
        position: addItemTarget.invoice_items?.length || 0,
      });
      toast.success("Item added.");
      setAddItemTarget(null);
      await fetchInvoices();
    } catch (error) {
      showApiErrors(error);
    } finally {
      setAddingItem(false);
    }
  };

  /* ═══════ DELETE ═══════ */
  const confirmDeleteInvoice = async () => {
    if (!deleteInvoiceTarget || deletingInvoice) return;
    setDeletingInvoice(true);
    try {
      await api.delete(`invoices/update/invoices/${deleteInvoiceTarget.id}/`);
      toast.success("Invoice deleted.");
      setDeleteInvoiceTarget(null);
      await fetchInvoices();
    } catch {
      toast.error("Could not delete invoice.");
    } finally {
      setDeletingInvoice(false);
    }
  };
  const confirmDeleteItem = async () => {
    if (!deleteItemTarget || deletingItem) return;
    setDeletingItem(true);
    try {
      await api.delete(`invoices/update/items/${deleteItemTarget.id}/`);
      toast.success("Item deleted.");
      setDeleteItemTarget(null);
      await fetchInvoices();
    } catch {
      toast.error("Could not delete item.");
    } finally {
      setDeletingItem(false);
    }
  };

  /* ═══════ DOWNLOAD ═══════ */
  const downloadInvoice = async (inv) => {
    if (downloadingId) return;
    setDownloadingId(inv.id);
    try {
      const resp = await api.get(`invoices/download/invoices/${inv.id}/`, {
        responseType: "blob",
      });
      const blob = new Blob([resp.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${inv.invoice_code}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Invoice downloaded.");
    } catch (error) {
      let msg = "Could not download invoice.";
      if (error.response?.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const parsed = JSON.parse(text);
          msg = parsed.detail || msg;
        } catch { /* ignore */ }
      }
      toast.error(msg);
    } finally {
      setDownloadingId(null);
    }
  };

  /* ═══════ AUTO generate ═══════ */
  const GenerateInvoiceAuto = async (inv) => {
    if (generatingId) return;
    setGeneratingId(inv.id);
    try {
      const resp = await api.post(`invoices/generate/invoices/auto/${inv.id}/`);
      toast.success(resp.data?.message || "Full invoice generated.");
      await fetchInvoices();
    } catch (error) {
      showApiErrors(error);
    } finally {
      setGeneratingId(null);
    }
  };

  /* ═══════ MANUAL generate ═══════ */
  const openManual = (proj, invoice) => {
    const remaining = projectRemaining(proj);
    const sourceItems = invoice.invoice_items || [];
    const items = sourceItems.length > 0
      ? sourceItems.map((it) => ({
          key: uid(),
          title: it.title || "",
          quantity: String(it.quantity ?? 1),
          unit_price: String(it.unit_price ?? ""),
        }))
      : [newItem()];

    setManualTarget({ project: proj, sourceInvoice: invoice, remaining });
    setManualForm({
      amount_to_pay: String(remaining > 0 ? remaining : ""),
      currency: proj.currency || "TZS",
      invoice_items: items,
    });
    setManualErrors({});
    setManualOpen(true);
  };

  const closeManual = () => {
    if (manualSubmitting) return;
    setManualOpen(false);
    setManualTarget(null);
  };

  const updateManualItem = (idx, field, value) =>
    setManualForm((prev) => ({
      ...prev,
      invoice_items: prev.invoice_items.map((it, i) =>
        i === idx ? { ...it, [field]: value } : it
      ),
    }));
  const addManualItem = () =>
    setManualForm((prev) => ({ ...prev, invoice_items: [...prev.invoice_items, newItem()] }));
  const removeManualItem = (idx) =>
    setManualForm((prev) => ({
      ...prev,
      invoice_items: prev.invoice_items.length === 1
        ? prev.invoice_items
        : prev.invoice_items.filter((_, i) => i !== idx),
    }));

  const manualComputedTotal = useMemo(
    () => manualForm.invoice_items.reduce(
      (s, it) => s + Number(it.quantity || 0) * Number(it.unit_price || 0), 0
    ),
    [manualForm.invoice_items]
  );

  const validateManual = () => {
    const next = {};
    const amt = Number(manualForm.amount_to_pay);
    if (manualForm.amount_to_pay === "" || Number.isNaN(amt)) {
      next.amount_to_pay = "Enter a valid amount.";
    } else if (amt <= 0) {
      next.amount_to_pay = "Amount must be greater than zero.";
    } else if (manualTarget && amt > manualTarget.remaining) {
      next.amount_to_pay = `Exceeds remaining (${formatMoney(manualTarget.remaining, manualTarget.project.currency)}).`;
    }
    manualForm.invoice_items.forEach((it, idx) => {
      if (!it.title.trim()) next[`item_title_${idx}`] = "Title required.";
      if (Number(it.quantity) <= 0) next[`item_qty_${idx}`] = "Qty > 0.";
      if (Number(it.unit_price) < 0) next[`item_price_${idx}`] = "Price ≥ 0.";
    });
    setManualErrors(next);
    return Object.keys(next).length === 0;
  };

  const submitManual = async (e) => {
    e.preventDefault();
    if (manualSubmitting || !manualTarget) return;
    if (!validateManual()) return toast.error("Fix the highlighted fields.");

    setManualSubmitting(true);
    try {
      const payload = {
        amount_to_pay: Number(manualForm.amount_to_pay),
        currency: manualForm.currency,
        invoice_items: manualForm.invoice_items.map((it, idx) => ({
          title: it.title.trim(),
          quantity: Number(it.quantity),
          unit_price: Number(it.unit_price),
          currency: manualForm.currency,
          position: idx,
        })),
      };
      const resp = await api.post(
        `invoices/generate/invoices/manual/${manualTarget.sourceInvoice.id}/`,
        payload
      );
      toast.success(resp.data?.message || "Invoice generated.");
      setManualOpen(false);
      setManualTarget(null);
      await fetchInvoices();
    } catch (error) {
      showApiErrors(error);
    } finally {
      setManualSubmitting(false);
    }
  };

  
 const toggleProjectExpanded = (projectId) => {
  setExpandedProjects((prev) => {
    const next = new Set(prev);
    if (next.has(projectId)) next.delete(projectId);
    else next.add(projectId);
    return next;
  });
};



  /* ═══════ API errors ═══════ */
  function showApiErrors(error) {
    const data = error?.response?.data;
    if (!data) return toast.error("Network error.");
    if (typeof data === "string") return toast.error(data);
    if (Array.isArray(data)) return data.forEach((m) => toast.error(String(m)));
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
      msgs.length ? msgs.forEach((m) => toast.error(m)) : toast.error("Something went wrong.");
    }
  }

  /* ═══════ LOADING ═══════ */
  if (isFetching) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <div className="flex flex-col items-center gap-3 text-neutral-500">
          <Loader2 className="h-8 w-8 animate-spin text-red-600" />
          <p className="text-sm">Loading invoices…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900 sm:text-3xl">Invoices</h1>
            <p className="mt-1 text-sm text-neutral-500">
              {projects.length === 0
                ? "No invoices yet."
                : `${projects.length} project${projects.length === 1 ? "" : "s"} with invoices.`}
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus-visible:ring-2 focus-visible:ring-red-500 sm:self-auto"
          >
            <Plus className="h-4 w-4" /> New invoice
          </button>
        </header>

        {projects.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-neutral-200 bg-white px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <Receipt className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-neutral-900">No invoices yet</h2>
            <p className="mt-1 max-w-sm text-sm text-neutral-500">
              Create your first invoice for one of your projects.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              <Plus className="h-4 w-4" /> Create invoice
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {projects.map((proj) => {
              const invoices = projectInvoices(proj);
              const billed = projectBilled(proj);
              const remaining = projectRemaining(proj);
              const fullyBilled = remaining <= 0;

              // ═══ MPYA ═══
              const isExpanded = expandedProjects.has(proj.id);
              const hasMore = invoices.length > INVOICE_PREVIEW_COUNT;
              const visibleInvoices = isExpanded
                ? invoices
                : invoices.slice(0, INVOICE_PREVIEW_COUNT);


              return (
                <article key={proj.id} className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
                  <div className="border-b border-neutral-100 px-6 py-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                      <User2 className="h-3.5 w-3.5" />
                      <span className="font-semibold text-neutral-800">
                        {proj.client_name || "—"}
                      </span>
                      {proj.client_company && (
                        <>
                          <span className="text-neutral-300">·</span>
                          <Building2 className="h-3.5 w-3.5" />
                          <span>{proj.client_company}</span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1 text-lg font-bold text-neutral-900">{proj.title}</h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500">
                      <span className="font-mono">{proj.project_code}</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(proj.start_date)} <ArrowRight className="h-3 w-3" />
                        {formatDate(proj.due_date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Coins className="h-3.5 w-3.5" />
                        {formatMoney(proj.cost, proj.currency)}
                      </span>
                    </div>

                  {/* Billing progress */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-neutral-500">
                      <span className="font-medium">Billed:</span>
                      <span className="font-semibold text-neutral-800">
                        {formatMoney(billed, proj.currency)}
                      </span>
                    </span>

                    {fullyBilled ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                        <CheckCircle2 className="h-3 w-3" /> Fully billed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <span className="font-medium">Remaining:</span>
                        <span className="font-semibold">
                          {formatMoney(remaining, proj.currency)}
                        </span>
                      </span>
                    )}

                    {/* Invoice count / expand toggle */}
                    {invoices.length > 0 && (
                      hasMore ? (
                        <button
                          type="button"
                          onClick={() => toggleProjectExpanded(proj.id)}
                          className="ml-auto inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold text-neutral-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                          aria-expanded={isExpanded}
                        >
                          {isExpanded ? (
                            <>
                              Show less
                              <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              View all {invoices.length}
                              <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="ml-auto inline-flex items-center gap-1 text-neutral-400">
                          <Receipt className="h-3.5 w-3.5" />
                          {invoices.length} {invoices.length === 1 ? "invoice" : "invoices"}
                        </span>
                      )
                    )}
                  </div>
                                  
                 
                 
                 
                  </div>

                  <div className="px-6 py-4">
                    {invoices.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-neutral-200 px-4 py-6 text-center text-sm text-neutral-500">
                        No invoices for this project yet.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {visibleInvoices.map((inv) => (
                          <div key={inv.id} className="rounded-xl border border-neutral-200 bg-neutral-50/30">
                            <div className="flex items-start justify-between gap-3 px-4 py-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                                    STATUS_BADGE[inv.invoice_type] || STATUS_BADGE.PROFORMA_INVOICE
                                  }`}>
                                    {STATUS_LABEL[inv.invoice_type] || inv.invoice_type}
                                  </span>
                                  <span className="font-mono text-xs text-neutral-500">{inv.invoice_code}</span>
                                </div>
                                <p className="mt-1 text-base font-bold text-neutral-900">
                                  {formatMoney(inv.amount_to_pay, inv.currency)}
                                </p>
                                <p className="text-xs text-neutral-400">
                                  Created {formatDate(inv.created_at)}
                                </p>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => downloadInvoice(inv)}
                                  disabled={downloadingId === inv.id}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold text-neutral-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                                  aria-label={`Download ${inv.invoice_code}`}
                                >
                                  {downloadingId === inv.id
                                    ? <><Loader2 className="h-3 w-3 animate-spin" /> Preparing…</>
                                    : <><DownloadCloud className="h-3 w-3" /> PDF</>}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteInvoiceTarget(inv)}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                                  aria-label="Delete invoice"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>

                            <div className="border-t border-neutral-100 px-4 py-3">
                              <div className="flex items-center justify-between">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                                  Items ({inv.invoice_items?.length || 0})
                                </h4>
                                <button
                                  type="button"
                                  onClick={() => openAddItem(inv)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold text-neutral-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                                >
                                  <Plus className="h-3 w-3" /> Add item
                                </button>
                              </div>

                              {inv.invoice_items?.length === 0 ? (
                                <p className="mt-3 text-xs text-neutral-400">No items yet.</p>
                              ) : (
                                <ul className="mt-2 divide-y divide-neutral-100">
                                  {inv.invoice_items.map((it) => (
                                    <li key={it.id} className="group flex items-center gap-3 py-2">
                                      <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium text-neutral-900">
                                          {it.title || "(untitled)"}
                                        </p>
                                        <p className="text-xs text-neutral-500">
                                          {it.quantity} × {formatMoney(it.unit_price, it.currency)}
                                        </p>
                                      </div>
                                      <span className="text-sm font-semibold text-neutral-900">
                                        {formatMoney(it.total, it.currency)}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setDeleteItemTarget(it)}
                                        className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 opacity-0 transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
                                        aria-label="Delete item"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>

                            {/* Billing actions — PROFORMA only, and only if not fully billed */}
                            {inv.invoice_type === "PROFORMA_INVOICE" && !fullyBilled && (
                              <div className="flex flex-wrap items-center gap-2 border-t border-neutral-100 bg-white px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => GenerateInvoiceAuto(inv)}
                                  disabled={generatingId === inv.id}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                                  title={`Auto-bill remaining ${formatMoney(remaining, proj.currency)}`}
                                >
                                  {generatingId === inv.id
                                    ? <><Loader2 className="h-3 w-3 animate-spin" /> Preparing…</>
                                    : <><ArrowRight className="h-3 w-3" /> Complete billing (auto)</>}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openManual(proj, inv)}
                                  disabled={!!generatingId}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                                  title="Custom amount — pre-filled with remaining balance"
                                >
                                  <ArrowLeft className="h-3 w-3" /> Custom amount
                                </button>
                              </div>
                            )}
                          </div>
                        ))}

                        {!isExpanded && hasMore && (
                            <button
                              type="button"
                              onClick={() => toggleProjectExpanded(proj.id)}
                              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-neutral-200 bg-white py-3 text-xs font-semibold text-neutral-600 transition hover:border-red-300 hover:bg-red-50/50 hover:text-red-700"
                            >
                              <ChevronDown className="h-4 w-4" />
                              Show {invoices.length - INVOICE_PREVIEW_COUNT} more{" "}
                              {invoices.length - INVOICE_PREVIEW_COUNT === 1 ? "invoice" : "invoices"}
                            </button>
                          )}

                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* ═════════ CREATE INVOICE MODAL ═════════ */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <div className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm" onClick={closeCreate} />
          <div className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
                  <Receipt className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-neutral-900">New invoice</h2>
                  <p className="mt-0.5 text-sm text-neutral-500">Pick a project and add line items.</p>
                </div>
              </div>
              <button type="button" onClick={closeCreate} disabled={creating}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-50">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitCreate} className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-6">
                <Field label="Project" required error={createErrors.project}>
                  <div className="relative">
                    {createForm.project ? (
                      <div className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 shadow-sm">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-neutral-900">
                            {createForm.project.title}
                          </p>
                          <p className="truncate text-xs text-neutral-500">
                            {createForm.project.client_name} · {formatMoney(createForm.project.cost, createForm.project.currency)}
                          </p>
                        </div>
                        <button type="button" onClick={() => setCreateForm((p) => ({ ...p, project: null }))}
                          className="ml-2 rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-red-600">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                          <input value={projectQuery}
                            onChange={(e) => setProjectQuery(e.target.value)}
                            onFocus={() => setProjectPickerOpen(true)}
                            placeholder="Search project, client, or code…"
                            className={`${fieldClass(createErrors.project)} pl-9`} />
                        </div>
                        {projectPickerOpen && (
                          <>
                            <div className="fixed inset-0 z-10" onClick={() => setProjectPickerOpen(false)} />
                            <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1 shadow-lg">
                              {projectLoading ? (
                                <div className="flex items-center justify-center py-4">
                                  <Loader2 className="h-4 w-4 animate-spin text-red-600" />
                                </div>
                              ) : projectOptions.length === 0 ? (
                                <p className="px-3 py-3 text-xs text-neutral-500">No projects found.</p>
                              ) : (
                                projectOptions.map((p) => (
                                  <button key={p.id} type="button" onClick={() => pickProject(p)}
                                    className="group flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-red-50 focus:bg-red-50 focus:outline-none">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-xs font-bold text-red-600 ring-1 ring-inset ring-red-600/10 group-hover:bg-red-100">
                                      {(p.client_name || p.title || "?")[0].toUpperCase()}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="truncate text-sm font-semibold text-neutral-900">{p.title}</p>
                                        <span className="shrink-0 rounded-md bg-neutral-100 px-1.5 py-0.5 text-[10px] font-bold text-neutral-600 group-hover:bg-white">
                                          {p.currency}
                                        </span>
                                      </div>
                                      <p className="mt-0.5 truncate text-xs text-neutral-500">{p.client_name || "No client"}</p>
                                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-neutral-400">
                                        <span className="inline-flex items-center gap-1 font-medium text-neutral-600">
                                          <Coins className="h-3 w-3" />{Number(p.cost).toLocaleString()}
                                        </span>
                                        {p.start_date && (
                                          <span className="inline-flex items-center gap-1">
                                            <Calendar className="h-3 w-3" />{formatDate(p.start_date)}
                                            {p.due_date && (<><ArrowRight className="h-2.5 w-2.5" />{formatDate(p.due_date)}</>)}
                                          </span>
                                        )}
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

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Field label="Amount to pay" required error={createErrors.amount_to_pay} className="sm:col-span-2"
                    hint={createForm.project ? `Remaining: ${formatMoney(projectRemaining(createForm.project), createForm.project.currency)}` : null}>
                    <div className="relative">
                      <CircleDollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                      <input type="number" inputMode="decimal" min="0" step="any"
                        value={createForm.amount_to_pay}
                        onChange={(e) => setCreateForm((p) => ({ ...p, amount_to_pay: e.target.value }))}
                        placeholder="1000"
                        className={`${fieldClass(createErrors.amount_to_pay)} pl-9`} />
                    </div>
                  </Field>
                  <Field label="Currency" required>
                    <select value={createForm.currency}
                      onChange={(e) => setCreateForm((p) => ({ ...p, currency: e.target.value }))}
                      className={`${fieldClass(false)} appearance-none`}>
                      {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </Field>
                </div>

                <ItemsEditor
                  items={createForm.invoice_items}
                  currency={createForm.currency}
                  errors={createErrors}
                  onUpdate={updateCreateItem}
                  onAdd={addCreateItem}
                  onRemove={removeCreateItem}
                  computedTotal={createComputedTotal}
                  formatMoney={formatMoney}
                  fieldClass={fieldClass}
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-neutral-100 bg-neutral-50/70 px-6 py-4">
                <button type="button" onClick={closeCreate} disabled={creating}
                  className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50">
                  Cancel
                </button>
                <button type="submit" disabled={creating}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 hover:bg-red-700 disabled:opacity-70">
                  {creating ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating…</> : "Create invoice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════════ MANUAL GENERATE MODAL ═════════ */}
      {manualOpen && manualTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <div className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm" onClick={closeManual} />
          <div className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
                  <ArrowRight className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-neutral-900">Generate next invoice</h2>
                  <p className="mt-0.5 text-sm text-neutral-500">
                    Pre-filled with remaining balance — adjust as needed.
                  </p>
                </div>
              </div>
              <button type="button" onClick={closeManual} disabled={manualSubmitting}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-50">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitManual} className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-6">
                {/* Project info (read-only) */}
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Project</p>
                      <p className="mt-0.5 truncate text-sm font-bold text-neutral-900">
                        {manualTarget.project.title}
                      </p>
                      <p className="text-xs text-neutral-500">{manualTarget.project.client_name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-neutral-500">Total</p>
                      <p className="text-sm font-bold text-neutral-900">
                        {formatMoney(manualTarget.project.cost, manualTarget.project.currency)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-neutral-200 pt-3">
                    <div>
                      <p className="text-[10px] uppercase text-neutral-400">Billed</p>
                      <p className="text-sm font-semibold text-neutral-700">
                        {formatMoney(projectBilled(manualTarget.project), manualTarget.project.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-neutral-400">Remaining</p>
                      <p className="text-sm font-semibold text-amber-600">
                        {formatMoney(manualTarget.remaining, manualTarget.project.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-neutral-400">Source</p>
                      <p className="truncate text-sm font-semibold font-mono text-neutral-700">
                        {manualTarget.sourceInvoice.invoice_code}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Field label="Amount to bill" required error={manualErrors.amount_to_pay} className="sm:col-span-2"
                    hint={`Max ${formatMoney(manualTarget.remaining, manualTarget.project.currency)}`}>
                    <div className="relative">
                      <CircleDollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                      <input type="number" inputMode="decimal" min="0" step="any"
                        value={manualForm.amount_to_pay}
                        onChange={(e) => setManualForm((p) => ({ ...p, amount_to_pay: e.target.value }))}
                        className={`${fieldClass(manualErrors.amount_to_pay)} pl-9`} />
                    </div>
                  </Field>
                  <Field label="Currency" required>
                    <select value={manualForm.currency} disabled
                      className={`${fieldClass(false)} appearance-none disabled:opacity-70`}>
                      {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </Field>
                </div>

                {/* Type preview */}
                {Number(manualForm.amount_to_pay) > 0 && (
                  <div className={`rounded-lg px-3 py-2 text-xs ring-1 ring-inset ${
                    Number(manualForm.amount_to_pay) >= manualTarget.remaining
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
                      : "bg-amber-50 text-amber-700 ring-amber-600/20"
                  }`}>
                    {Number(manualForm.amount_to_pay) >= manualTarget.remaining ? (
                      <>This will create a <strong>FULL invoice</strong> — final bill for this project.</>
                    ) : (
                      <>This will create a <strong>PROFORMA invoice</strong> — you can bill the rest later.</>
                    )}
                  </div>
                )}

                <ItemsEditor
                  items={manualForm.invoice_items}
                  currency={manualForm.currency}
                  errors={manualErrors}
                  onUpdate={updateManualItem}
                  onAdd={addManualItem}
                  onRemove={removeManualItem}
                  computedTotal={manualComputedTotal}
                  formatMoney={formatMoney}
                  fieldClass={fieldClass}
                  extraNote={
                    Number(manualForm.amount_to_pay) > 0 &&
                    Number(manualForm.amount_to_pay) !== manualComputedTotal
                      ? `Line items total ${formatMoney(manualComputedTotal, manualForm.currency)} — invoice total will be ${formatMoney(Number(manualForm.amount_to_pay), manualForm.currency)}.`
                      : null
                  }
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-neutral-100 bg-neutral-50/70 px-6 py-4">
                <button type="button" onClick={closeManual} disabled={manualSubmitting}
                  className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50">
                  Cancel
                </button>
                <button type="submit" disabled={manualSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 hover:bg-red-700 disabled:opacity-70">
                  {manualSubmitting
                    ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating…</>
                    : "Generate invoice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════════ ADD ITEM MODAL ═════════ */}
      {addItemTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <div className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
            onClick={() => !addingItem && setAddItemTarget(null)} />
          <div className="relative w-full max-w-md overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-neutral-900">Add item</h3>
                <p className="mt-0.5 text-xs text-neutral-500">
                  to invoice <span className="font-mono">{addItemTarget.invoice_code}</span>
                </p>
              </div>
              <button type="button" onClick={() => setAddItemTarget(null)} disabled={addingItem}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-50">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={submitAddItem} className="px-6 py-5">
              <div className="space-y-3">
                <Field label="Title" required error={addItemErrors.title}>
                  <input autoFocus value={addItemForm.title}
                    onChange={(e) => setAddItemForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Homepage design"
                    className={fieldClass(addItemErrors.title)} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Quantity" required error={addItemErrors.quantity}>
                    <input type="number" min="1" step="1" value={addItemForm.quantity}
                      onChange={(e) => setAddItemForm((p) => ({ ...p, quantity: e.target.value }))}
                      className={fieldClass(addItemErrors.quantity)} />
                  </Field>
                  <Field label="Unit price" required error={addItemErrors.unit_price}>
                    <input type="number" min="0" step="any" inputMode="decimal" value={addItemForm.unit_price}
                      onChange={(e) => setAddItemForm((p) => ({ ...p, unit_price: e.target.value }))}
                      placeholder="0.00"
                      className={fieldClass(addItemErrors.unit_price)} />
                  </Field>
                </div>
              </div>
              <div className="mt-5 flex justify-end gap-3 border-t border-neutral-100 pt-4">
                <button type="button" onClick={() => setAddItemTarget(null)} disabled={addingItem}
                  className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50">
                  Cancel
                </button>
                <button type="submit" disabled={addingItem}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-70">
                  {addingItem ? <><Loader2 className="h-4 w-4 animate-spin" /> Adding…</> : "Add item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════════ DELETE CONFIRM ═════════ */}
      {(deleteInvoiceTarget || deleteItemTarget) && (
        <DeleteConfirmModal
          title={deleteInvoiceTarget ? "Delete this invoice?" : "Delete this item?"}
          subtitle={
            deleteInvoiceTarget
              ? <><span className="font-semibold">{deleteInvoiceTarget.invoice_code}</span> and all its items will be removed.</>
              : <><span className="font-semibold">{deleteItemTarget?.title || "(untitled)"}</span> will be removed.</>
          }
          submitting={deletingInvoice || deletingItem}
          onCancel={() => {
            if (!deletingInvoice && !deletingItem) {
              setDeleteInvoiceTarget(null);
              setDeleteItemTarget(null);
            }
          }}
          onConfirm={deleteInvoiceTarget ? confirmDeleteInvoice : confirmDeleteItem}
        />
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   Reusable items editor (used by both modals)
   ══════════════════════════════════════════════════════════ */
function ItemsEditor({ items, currency, errors, onUpdate, onAdd, onRemove, computedTotal, formatMoney, fieldClass, extraNote }) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-neutral-50/40 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-neutral-900">Line items</h3>
          <p className="mt-0.5 text-xs text-neutral-500">
            {items.length === 1 ? "1 item" : `${items.length} items`}
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-3">
        {items.map((it, idx) => {
          const lineTotal = Number(it.quantity || 0) * Number(it.unit_price || 0);
          return (
            <div key={it.key} className="rounded-xl border border-neutral-200 bg-white p-3 shadow-sm transition focus-within:border-red-300 focus-within:ring-2 focus-within:ring-red-500/10">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-600">
                  <Hash className="h-3 w-3" /> {idx + 1}
                </span>
                <button type="button" onClick={() => onRemove(idx)}
                  disabled={items.length === 1}
                  className="rounded-lg p-1 text-neutral-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={`Remove item ${idx + 1}`}
                  title={items.length === 1 ? "At least one item is required" : "Remove item"}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-12">
                  <input value={it.title}
                    onChange={(e) => onUpdate(idx, "title", e.target.value)}
                    placeholder="Title, e.g. Logo design"
                    className={fieldClass(errors[`item_title_${idx}`])} />
                  {errors[`item_title_${idx}`] && (
                    <p className="mt-1 text-xs text-red-600">{errors[`item_title_${idx}`]}</p>
                  )}
                </div>
                <div className="col-span-4 sm:col-span-3">
                  <input type="number" min="1" step="1" value={it.quantity}
                    onChange={(e) => onUpdate(idx, "quantity", e.target.value)}
                    placeholder="Qty"
                    className={fieldClass(errors[`item_qty_${idx}`])}
                    aria-label={`Quantity for item ${idx + 1}`} />
                </div>
                <div className="col-span-8 sm:col-span-4">
                  <input type="number" min="0" step="any" inputMode="decimal" value={it.unit_price}
                    onChange={(e) => onUpdate(idx, "unit_price", e.target.value)}
                    placeholder="Unit price"
                    className={fieldClass(errors[`item_price_${idx}`])}
                    aria-label={`Unit price for item ${idx + 1}`} />
                </div>
                <div className="col-span-12 sm:col-span-5">
                  <div className="flex h-[42px] items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      {currency}
                    </span>
                    <span className="font-mono font-semibold text-neutral-900">
                      {lineTotal.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <button type="button" onClick={onAdd}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-neutral-300 bg-white py-2.5 text-sm font-semibold text-neutral-600 transition hover:border-red-300 hover:bg-red-50/50 hover:text-red-700">
        <Plus className="h-4 w-4" /> Add line item
      </button>

      <div className="mt-4 space-y-1.5 border-t border-neutral-200 pt-3">
        <div className="flex items-center justify-between text-xs text-neutral-500">
          <span>Subtotal</span>
          <span className="font-mono">{formatMoney(computedTotal, currency)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-neutral-900">Line items total</span>
          <span className="text-lg font-bold text-neutral-900">
            {formatMoney(computedTotal, currency)}
          </span>
        </div>
        {extraNote && (
          <p className="pt-1 text-xs text-amber-600">{extraNote}</p>
        )}
      </div>
    </div>
  );
}

function DeleteConfirmModal({ title, subtitle, submitting, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-sm overflow-hidden rounded-t-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:rounded-2xl">
        <div className="px-6 pb-2 pt-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <Trash2 className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-center text-lg font-bold text-neutral-900">{title}</h3>
          <p className="mt-1 text-center text-sm text-neutral-500">
            {subtitle}<br />This action cannot be undone.
          </p>
        </div>
        <div className="flex items-center gap-3 px-6 pb-6 pt-5">
          <button type="button" onClick={onCancel} disabled={submitting}
            className="flex-1 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={submitting}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-70">
            {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Deleting…</> : "Yes, delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
