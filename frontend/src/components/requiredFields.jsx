// components/RequiredFieldsOkPopup.jsx
import { useNavigate } from "react-router-dom";

export default function RequiredFieldsOkPopup({ userDisplayName }) {
  const navigate = useNavigate();

  // Badilisha hizi kulingana na fields zako halisi
  const checklist = [
    { label: "Company name", done: false },
    { label: "Company address", done: false },
    { label: "Contact phone", done: false },
    { label: "Company logo", done: false },
    { label: "At least one payment method", done: false },
  ];

  const completed = checklist.filter((i) => i.done).length;
  const total = checklist.length;
  const percent = Math.round((completed / total) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="required-fields-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Backdrop — hakuna onClick: wall haifungiki */}
      <div className="absolute inset-0 bg-neutral-900/50 backdrop-blur-md animate-[fadeIn_.25s_ease-out]" />

      {/* Card */}
      <div className="relative w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-[0_24px_60px_-12px_rgba(220,38,38,0.35)] ring-1 ring-neutral-900/5 animate-[popIn_.35s_cubic-bezier(.34,1.56,.64,1)]">
     
        <div className="px-7 pb-7 pt-6 sm:px-8">
          {/* Icon */}
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-red-50 to-red-100 ring-1 ring-red-200/60">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-8 w-8 text-red-600"
              aria-hidden="true"
            >
              <path d="M12 9v4M12 17h.01" />
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            </svg>
          </div>

          {/* Heading */}
          <h2
            id="required-fields-title"
            className="mt-5 text-center text-[22px] font-bold tracking-tight text-neutral-900"
          >
            Hi {userDisplayName} 👋
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-center text-sm leading-relaxed text-neutral-500">
            Almost there! Complete your company profile to unlock the full
            dashboard and start sending invoices.
          </p>

          {/* Progress */}
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-neutral-500">Progress</span>
              <span className="text-red-600">
                {completed}/{total} · {percent}%
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-neutral-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-red-500 to-red-600 transition-all duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          {/* Checklist */}
          <ul className="mt-5 space-y-2.5 rounded-2xl bg-neutral-50 p-4 ring-1 ring-inset ring-neutral-100">
            {checklist.map((item) => (
              <li key={item.label} className="flex items-center gap-3 text-sm">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ring-1 ${
                    item.done
                      ? "bg-emerald-500 text-white ring-emerald-500"
                      : "bg-white text-neutral-300 ring-neutral-200"
                  }`}
                  aria-hidden="true"
                >
                  {item.done ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
                      <path d="m5 12 5 5L20 7" />
                    </svg>
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-neutral-300" />
                  )}
                </span>
                <span
                  className={
                    item.done
                      ? "text-neutral-400 line-through"
                      : "text-neutral-700"
                  }
                >
                  {item.label}
                </span>
              </li>
            ))}
          </ul>

          {/* CTA */}
          <button
            type="button"
            onClick={() => navigate("/dashboard-me/company-manage/")}
            className="group mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-red-600/30 transition hover:bg-red-700 hover:shadow-red-700/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 active:scale-[0.99] cursor-pointer"
          >
            Complete my profile
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 transition-transform group-hover:translate-x-0.5">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>

          <p className="mt-3 text-center text-xs text-neutral-400">
            Takes less than 2 minutes
          </p>
        </div>
      </div>
    </div>
  );
}

