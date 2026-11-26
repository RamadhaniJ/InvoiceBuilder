import { useContext, useEffect, useMemo, useState } from "react";
import { AuthenticationContext } from "../apis/authProvider";
import RequiredFieldsOkPopup from "../components/requiredFields";

/* ════════════════════════════════════════════════════════════
   DUMMY DATA  —  replace everything in this block later
   ════════════════════════════════════════════════════════════ */

const STATS = [
  {
    label: "Total revenue",
    value: "$48,290",
    delta: "+12.4%",
    positive: true,
    hint: "vs last month",
    series: [12, 18, 14, 22, 19, 28, 26, 34],
    icon: "revenue",
  },
  {
    label: "Invoices sent",
    value: "1,284",
    delta: "+8.1%",
    positive: true,
    hint: "vs last month",
    series: [8, 10, 9, 14, 12, 16, 15, 20],
    icon: "invoice",
  },
  {
    label: "Outstanding",
    value: "$9,420",
    delta: "-3.2%",
    positive: true,
    hint: "vs last month",
    series: [22, 20, 21, 18, 19, 15, 16, 13],
    icon: "clock",
  },
  {
    label: "Paid this month",
    value: "96.2%",
    delta: "+2.3%",
    positive: true,
    hint: "vs last month",
    series: [14, 15, 16, 15, 18, 19, 21, 22],
    icon: "check",
  },
];

const REVENUE = [
  { month: "Jan", value: 18200, display: "$18.2k" },
  { month: "Feb", value: 24600, display: "$24.6k" },
  { month: "Mar", value: 21300, display: "$21.3k" },
  { month: "Apr", value: 31800, display: "$31.8k" },
  { month: "May", value: 27400, display: "$27.4k" },
  { month: "Jun", value: 39900, display: "$39.9k" },
  { month: "Jul", value: 48290, display: "$48.3k" },
];

const INVOICES = [
  { id: "INV-2024-0182", client: "Acme Corp",     date: "Jul 14, 2024", amount: "$4,200.00", status: "Paid" },
  { id: "INV-2024-0181", client: "Northwind Ltd", date: "Jul 12, 2024", amount: "$1,850.00", status: "Pending" },
  { id: "INV-2024-0180", client: "Globex Inc",    date: "Jul 10, 2024", amount: "$7,300.00", status: "Paid" },
  { id: "INV-2024-0179", client: "Initech",       date: "Jul 08, 2024", amount: "$980.00",   status: "Overdue" },
  { id: "INV-2024-0178", client: "Umbrella Co",   date: "Jul 05, 2024", amount: "$2,640.00", status: "Paid" },
];

const ACTIVITY = [
  { title: "Payment received from Acme Corp", meta: "$4,200.00", time: "2h ago", tone: "success" },
  { title: "Invoice INV-2024-0181 sent to Northwind Ltd", meta: "$1,850.00", time: "5h ago", tone: "info" },
  { title: "Receipt generated for payout #P-9921", meta: "$3,100.00", time: "1d ago", tone: "neutral" },
  { title: "New client added: Umbrella Co", meta: "—", time: "1d ago", tone: "neutral" },
];

const QUICK_ACTIONS = [
  { label: "New invoice",      hint: "Bill a client",        icon: "invoice" },
  { label: "Add client",       hint: "Grow your network",    icon: "user" },
  { label: "Generate receipt", hint: "After a payout",       icon: "receipt" },
  { label: "Export report",    hint: "Download as CSV",      icon: "download" },
];

/* ════════════════════════════════════════════════════════════
   Small building blocks
   ════════════════════════════════════════════════════════════ */

const ICONS = {
  revenue: (
    <path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
  ),
  invoice: (
    <>
      <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
      <path d="M14 2v6h6M8 13h8M8 17h5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  receipt: (
    <>
      <path d="M4 2h16v20l-4-2-4 2-4-2-4 2V2z" />
      <path d="M8 7h8M8 11h8M8 15h5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12M7 10l5 5 5-5" />
      <path d="M4 21h16" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </>
  ),
};

function Icon({ name, className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

/* Tiny inline sparkline */
function Sparkline({ data, stroke = "#dc2626", fill = "rgba(220,38,38,0.10)" }) {
  const w = 96;
  const h = 32;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;

  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 4) - 2;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = points.join(" ");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-8 w-24" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`0,${h} ${line} ${w},${h}`} fill={fill} />
      <polyline points={line} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const STATUS_STYLES = {
  Paid:    "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  Overdue: "bg-red-50 text-red-700 ring-red-600/20",
};

const TONE_STYLES = {
  success: "bg-emerald-500",
  info:    "bg-red-500",
  neutral: "bg-neutral-300",
};

/* ════════════════════════════════════════════════════════════
   Page
   ════════════════════════════════════════════════════════════ */

export default function DashBoardPage() {
  const { userEmail, refreshAuth} = useContext(AuthenticationContext);
  const [showRequiredFieldPopup, setShowRequiredFieldPopup] = useState(true)


useEffect(() => {
  let cancelled = false;
  (async () => {
    try {
      const resp = await refreshAuth();
      if (!cancelled) setShowRequiredFieldPopup(!resp?.required_fields_ok);
    } catch {
      if (!cancelled) setShowRequiredFieldPopup(true);
    }
  })();
  return () => { cancelled = true; };
}, [refreshAuth]);




  const { greeting, today } = useMemo(() => {
    const now = new Date();
    const hour = now.getHours();
    return {
      greeting:
        hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening",
      today: now.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      }),
    };
  }, []);

  const maxRevenue = Math.max(...REVENUE.map((r) => r.value));

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 antialiased">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-10">

        {/* ── Header ──────────────────────────────────────────── */}
        <header className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-red-600">
              {today}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
              {greeting}, Jane
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              Here's what's happening with your business today.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative hidden sm:block">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                <Icon name="search" className="h-4 w-4" />
              </span>
              <input
                type="search"
                placeholder="Search invoices, clients…"
                className="w-56 rounded-xl border border-neutral-200 bg-white py-2.5 pl-9 pr-3 text-sm text-neutral-800 shadow-sm outline-none transition placeholder:text-neutral-400 focus:border-red-300 focus:ring-2 focus:ring-red-500/20"
              />
            </div>

            {/* Notifications */}
            <button
              type="button"
              aria-label="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-600 shadow-sm transition hover:bg-neutral-50 hover:text-neutral-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              <Icon name="bell" className="h-5 w-5" />
              <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-red-600 ring-2 ring-white" />
            </button>

            {/* Primary action */}
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
            >
              <Icon name="plus" className="h-4 w-4" />
              New invoice
            </button>
          </div>
        </header>

        {/* ── Stat cards ──────────────────────────────────────── */}
        <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {STATS.map((stat) => (
            <article
              key={stat.label}
              className="group rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm transition hover:border-neutral-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                    {stat.label}
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-neutral-900">
                    {stat.value}
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
                  <Icon name={stat.icon} className="h-5 w-5" />
                </span>
              </div>

              <div className="mt-4 flex items-end justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                    stat.positive
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
                      : "bg-red-50 text-red-700 ring-red-600/20"
                  }`}
                >
                  {stat.delta}
                </span>
                <span className="text-[11px] text-neutral-400">{stat.hint}</span>
              </div>

              <div className="mt-3 flex justify-end">
                <Sparkline data={stat.series} />
              </div>
            </article>
          ))}
        </section>

        {/* ── Revenue chart + Quick actions ───────────────────── */}
        <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
          {/* Revenue */}
          <article className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm xl:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-neutral-900">
                  Revenue overview
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Monthly revenue for the last 7 months.
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-neutral-200 bg-neutral-50 p-1 text-xs font-medium">
                {["7M", "12M", "YTD"].map((tab, i) => (
                  <button
                    key={tab}
                    type="button"
                    className={`rounded-lg px-3 py-1.5 transition ${
                      i === 0
                        ? "bg-white text-neutral-900 shadow-sm"
                        : "text-neutral-500 hover:text-neutral-800"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex h-56 items-end gap-3">
              {REVENUE.map((r) => (
                <div
                  key={r.month}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className="relative w-full rounded-t-lg bg-gradient-to-t from-red-600 to-red-400 transition-all duration-300 group-hover:from-red-700 group-hover:to-red-500"
                      style={{ height: `${(r.value / maxRevenue) * 100}%` }}
                    >
                      <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-neutral-900 px-2 py-1 text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                        {r.display}
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-neutral-400">
                    {r.month}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-neutral-100 pt-4 text-sm">
              <span className="text-neutral-500">
                Best month:{" "}
                <span className="font-semibold text-neutral-900">July — $48.3k</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Up 12.4% from last month
              </span>
            </div>
          </article>

          {/* Quick actions */}
          <article className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold tracking-tight text-neutral-900">
              Quick actions
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Jump straight into the things you do most.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  className="group flex flex-col items-start gap-3 rounded-xl border border-neutral-200 bg-white p-4 text-left transition hover:border-red-200 hover:bg-red-50/50 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10 transition group-hover:bg-red-600 group-hover:text-white group-hover:ring-red-600">
                    <Icon name={action.icon} className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-neutral-900">
                      {action.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-neutral-500">
                      {action.hint}
                    </span>
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-red-100 bg-red-50 p-4">
              <p className="text-sm font-semibold text-red-900">
                Automate your receipts
              </p>
              <p className="mt-1 text-xs leading-relaxed text-red-700/90">
                Turn on auto-receipts so every payout gets documented for you.
              </p>
              <button
                type="button"
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
              >
                Enable now
              </button>
            </div>
          </article>
        </section>

        {/* ── Recent invoices + Activity ──────────────────────── */}
        <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
          {/* Invoices table */}
          <article className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm xl:col-span-2">
            <div className="flex items-center justify-between px-6 py-5">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-neutral-900">
                  Recent invoices
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Your latest billing activity.
                </p>
              </div>
              <button
                type="button"
                className="text-sm font-semibold text-red-600 transition hover:text-red-700"
              >
                View all
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-y border-neutral-100 bg-neutral-50/60 text-[11px] uppercase tracking-wider text-neutral-400">
                    <th className="px-6 py-3 font-semibold">Invoice</th>
                    <th className="px-6 py-3 font-semibold">Client</th>
                    <th className="px-6 py-3 font-semibold">Date</th>
                    <th className="px-6 py-3 text-right font-semibold">Amount</th>
                    <th className="px-6 py-3 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {INVOICES.map((inv) => (
                    <tr key={inv.id} className="transition hover:bg-neutral-50">
                      <td className="px-6 py-3.5 font-medium text-neutral-900">
                        {inv.id}
                      </td>
                      <td className="px-6 py-3.5 text-neutral-600">{inv.client}</td>
                      <td className="px-6 py-3.5 text-neutral-500">{inv.date}</td>
                      <td className="px-6 py-3.5 text-right font-semibold text-neutral-900">
                        {inv.amount}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                            STATUS_STYLES[inv.status]
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          {/* Activity feed */}
          <article className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold tracking-tight text-neutral-900">
                Recent activity
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
                Live
              </span>
            </div>

            <ol className="mt-5 space-y-5">
              {ACTIVITY.map((item, i) => (
                <li key={i} className="relative flex gap-3">
                  {/* Connector line */}
                  {i !== ACTIVITY.length - 1 && (
                    <span className="absolute left-[5px] top-4 h-full w-px bg-neutral-200" />
                  )}

                  <span
                    className={`relative mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-white ${
                      TONE_STYLES[item.tone]
                    }`}
                  />

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-snug text-neutral-800">
                      {item.title}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-neutral-400">
                      <span className="font-semibold text-neutral-600">
                        {item.meta}
                      </span>
                      <span>·</span>
                      <span>{item.time}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>

            <button
              type="button"
              className="mt-6 w-full rounded-xl border border-neutral-200 py-2.5 text-sm font-semibold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50"
            >
              View full history
            </button>
          </article>
        </section>
      </div>
        {showRequiredFieldPopup && userEmail && (
        <RequiredFieldsOkPopup userDisplayName={userEmail.split("@")[0]} />
      )}
    </div>
  );
}