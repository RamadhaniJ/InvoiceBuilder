import { useEffect, useState } from "react";
import { useLocation, Link } from "react-router-dom"; // adjust if using Next.js

const PATH = [
  {
    label: "Dashboard",
    href: "/dashboard-me/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <rect x="3" y="3" width="7" height="9" rx="1" />
        <rect x="14" y="3" width="7" height="5" rx="1" />
        <rect x="14" y="12" width="7" height="9" rx="1" />
        <rect x="3" y="16" width="7" height="5" rx="1" />
      </svg>
    ),
  },
  {
    label: "Profile",
    href: "/dashboard-me/company-manage/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h.01M9 13h.01M9 17h.01M15 9h.01M15 13h.01M15 17h.01" />
      </svg>
    ),
  },
  {
    label: "Clients",
    href: "/dashboard-me/clients/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    label: "Projects",
    href: "/dashboard-me/projects/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
      </svg>
    ),
  },
  {
    label: "Invoices",
    href: "/dashboard-me/invoices/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
        <path d="M14 2v6h6M8 13h8M8 17h5" />
      </svg>
    ),
  },
  {
    label: "Payments & Receipts",
    href: "/dashboard-me/payments/receipts/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <path d="M4 2h16v20l-4-2-4 2-4-2-4 2V2z" />
        <path d="M8 7h8M8 11h8M8 15h5" />
      </svg>
    ),
  },
  {
    label: "Activity",
    href: "/activity",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
      </svg>
    ),
  },
  {
    label: "Settings",
    href: "/settings",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
];



export default function SideBar() {
  const location = useLocation();
  const [activePath, setActivePath] = useState(location.pathname);

  // Keep active state in sync with route changes
  useEffect(() => {
    setActivePath(location.pathname);
  }, [location.pathname]);

  const isActive = (href) =>
    activePath === href || activePath.startsWith(href + "/");

  return (
    <aside className="sticky top-0 flex h-screen w-64 flex-col border-r border-neutral-200 bg-white">
      {/* ── Brand ─────────────────────────────────────────────── */}
      <div className="group relative flex items-center justify-center px-5 pb-5 pt-6">
        {/* Soft brand glow behind the plate */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-28 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500/10 blur-2xl transition-all duration-500 group-hover:bg-red-500/20 group-hover:blur-3xl" />

        {/* Logo plate */}
        <div className="relative flex w-full items-center justify-center rounded-2xl bg-gradient-to-b from-white to-neutral-50 px-4 py-3 transition-all duration-300 ease-out group-hover:-translate-y-0.5 group-hover:ring-red-200 group-hover:shadow-[0_1px_2px_rgba(0,0,0,0.04),0_18px_34px_-14px_rgba(220,38,38,0.22)]">
          {/* Top sheen */}
          <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-b from-white/80 via-white/0 to-transparent" />

          {/* Gradient accent line under the logo */}
          <span className="pointer-events-none absolute -bottom-px left-1/2 h-px w-10 -translate-x-1/2 rounded-full bg-gradient-to-r from-transparent via-red-400 to-transparent transition-all duration-500 ease-out group-hover:w-24" />

          <img
            src="/new_chapter-04.png"
            alt="Company logo"
            className="relative h-14 w-auto max-w-[150px] object-contain drop-shadow-sm transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        </div>
      </div>

      {/* ── Navigation ────────────────────────────────────────── */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        <p className="px-3 pb-2 pt-4 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
          Menu
        </p>

        {PATH.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              to={item.href}
              aria-current={active ? "page" : undefined}
              className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
                active
                  ? "bg-red-50 text-red-700"
                  : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
              }`}
            >
              {/* Active indicator bar */}
              {active && (
                <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r-full bg-red-600" />
              )}

              <span
                className={`shrink-0 transition-colors ${
                  active
                    ? "text-red-600"
                    : "text-neutral-400 group-hover:text-neutral-700"
                }`}
              >
                {item.icon}
              </span>

              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* ── User / Footer ─────────────────────────────────────── */}
      <div className="border-t border-neutral-200 p-3">
        <div className="group flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-neutral-100">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-600 text-sm font-semibold text-white shadow-sm shadow-red-600/20">
            JD
          </div>

          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-semibold text-neutral-900">
              Jane Doe
            </p>
            <p className="truncate text-xs text-neutral-500">
              jane@company.com
            </p>
          </div>

          <button
            type="button"
            aria-label="Sign out"
            className="rounded-md p-1.5 text-neutral-400 transition-colors hover:bg-white hover:text-red-600"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}