import { use, useCallback, useContext, useEffect, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { toast } from "react-toastify";
import api from "../apis/apisPage";
import { AuthenticationContext } from "../apis/authProvider";
import { Navigate, useNavigate } from "react-router-dom";

const TAGLINES = [
  "Create an invoice in a second.",
  "Receipts generated automatically after every payout.",
  "Track every activity across your business.",
  "Ready when you are.",
];

function GoogleIcon({ className = "h-5 w-5" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18A10.98 10.98 0 0 0 1 12c0 1.78.43 3.45 1.18 4.94l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}



export default function GoogleAuthenticationPage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const {refreshAuth} = useContext(AuthenticationContext);
  const navigate = useNavigate();

  // Rotate taglines — one interval, cleaned up properly.
  useEffect(() => {
    const id = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % TAGLINES.length);
    }, 3800);
    return () => clearInterval(id);
  }, []);

  const handleError = useCallback(() => {
    setIsLoading(false);
    toast.error("Google sign-in failed. Please try again.");
  }, []);

  const handleSuccess = useCallback(async (credentialResponse) => {
    if (!credentialResponse?.credential) {
      toast.error("No credential returned by Google.");
      return;
    }

    setIsLoading(true);
    try {
      const { data } = await api.post("users/auth/google/", {
        id_token: credentialResponse.credential,
      });

      const user =  await refreshAuth()
      toast.success(data?.message ?? "Welcome back!");

      if (user.email){
         navigate("/dashboard-me", {replace : true}) 
        }else{
          navigate("/", {replace : true})
       }

      
    } catch (error) {
      const message =
        error?.response?.data?.detail ??
        error?.response?.data?.message ??
        "Something went wrong. Please try again.";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <div className="min-h-screen bg-white text-neutral-900 antialiased">
      <div className="grid min-h-screen lg:grid-cols-2">
          {/* ── Brand panel ─────────────────────────────────────────── */}
          <aside className="relative hidden overflow-hidden bg-gradient-to-br from-red-600 via-red-700 to-red-900 p-12 lg:flex lg:flex-col lg:justify-between">
            {/* Soft light blooms */}
            <div className="pointer-events-none absolute -left-24 -top-32 h-96 w-96 rounded-full bg-white/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-red-400/30 blur-3xl" />

            {/* Faint grid texture, masked so it fades out toward the edges */}
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
                backgroundSize: "48px 48px",
                maskImage: "radial-gradient(ellipse at 30% 20%, #000 30%, transparent 75%)",
                WebkitMaskImage: "radial-gradient(ellipse at 30% 20%, #000 30%, transparent 75%)",
              }}
            />

            {/* ── Logo lockup ───────────────────────────────────────── */}
            <div className="relative flex items-center">
              {/* Halo behind the logo plate */}
              <div className="pointer-events-none absolute -inset-8 rounded-[3rem] bg-white/15 blur-2xl" />

              <div className="group relative flex items-center justify-center rounded-3xl  p-4 backdrop-blur-xl transition-all duration-500 hover:-translate-y-0.5 hover:bg-white/15 hover:ring-white/40 hover:shadow-red-950/60">
                {/* Top sheen for a glassy finish */}
                <div className="pointer-events-none absolute inset-0 rounded-3xl " />

                <img
                  src="/new_chapter-04.png"
                  alt="New Chapter"
                  className="relative h-20 w-auto max-w-[280px] object-contain drop-shadow-[0_6px_16px_rgba(0,0,0,0.35)] transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </div>
            </div>

            <div className="relative max-w-md">
              {/* Crossfading taglines — all rendered, only the active one is visible */}
              <div className="relative mt-8 h-28">
                {TAGLINES.map((line, index) => (
                  <p
                    key={line}
                    aria-hidden={index !== activeIndex}
                    className={`absolute inset-0 text-3xl font-semibold leading-snug tracking-tight text-white transition-all duration-700 ease-out ${
                      index === activeIndex
                        ? "translate-y-0 opacity-100"
                        : "pointer-events-none translate-y-3 opacity-0"
                    }`}
                  >
                    {line}
                  </p>
                ))}
              </div>

              {/* Progress dots */}
              <div className="mt-8 flex gap-2">
                {TAGLINES.map((line, index) => (
                  <span
                    key={line}
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                      index === activeIndex
                        ? "w-8 bg-white shadow-[0_0_12px_rgba(255,255,255,0.7)]"
                        : "w-2 bg-white/40"
                    }`}
                  />
                ))}
              </div>
            </div>

            <p className="relative flex items-center gap-2.5 text-sm text-white/70">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Bank-grade security · 256-bit encryption
            </p>
          </aside>
        {/* ── Auth panel ──────────────────────────────────────────── */}
        <main className="flex items-center justify-center px-6 py-14 sm:px-10">
          <div className="w-full max-w-sm">
            {/* Mobile logo */}
            <div className="mb-10 flex items-center gap-3 lg:hidden">
               <img src="/new_chapter-04.png" 
                  className="w-72 h-28"
                  alt="" srcset="" />
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
              Welcome back
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-neutral-500">
              Sign in to continue.  We'll verify you with
              Google in one tap.
            </p>

            {/* Custom button + invisible real Google OAuth iframe on top */}
            <div className="relative mt-8">
              <button
                type="button"
                disabled={isLoading}
                className="group flex w-full items-center justify-center gap-3 rounded-xl border border-neutral-200 bg-white px-5 py-3.5 text-sm font-semibold text-neutral-800 shadow-sm transition-all duration-200 hover:border-neutral-300 hover:bg-neutral-50 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isLoading ? (
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-200 border-t-red-600" />
                ) : (
                  <GoogleIcon />
                )}
                <span>
                  {isLoading ? "Signing you in…" : "Continue with Google"}
                </span>
              </button>

              <div
                className={`absolute inset-0 overflow-hidden rounded-xl opacity-0 [&>div]:!h-full [&>div]:!w-full [&_iframe]:!h-full [&_iframe]:!w-full ${
                  isLoading ? "pointer-events-none" : ""
                }`}
              >
                <GoogleLogin
                  onSuccess={handleSuccess}
                  onError={handleError}
                  width="400"
                />
              </div>
            </div>

            {/* Trust line */}
            <p className="mt-10 text-center text-xs leading-relaxed text-neutral-400">
              By continuing you agree to our{" "}
              <a href="/terms" className="font-medium text-neutral-600 underline-offset-2 hover:underline">
                Terms of Service
              </a>{" "}
              and{" "}
              <a href="/privacy" className="font-medium text-neutral-600 underline-offset-2 hover:underline">
                Privacy Policy
              </a>
              .
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}