import { useEffect } from "react";
import { BadgeCheck, GraduationCap, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();
  const displayName = user?.name?.trim() || user?.email || "there";
  const email = user?.email || "";

  useEffect(() => {
    document.title = "Dashboard | GovtQuest";
  }, []);

  return (
    <main className="relative isolate flex min-h-[calc(100vh-4rem)] items-center overflow-hidden bg-bg px-4 pb-16 pt-28 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_18%_16%,rgba(56,189,248,0.16),transparent_30%),radial-gradient(circle_at_84%_84%,rgba(251,191,36,0.1),transparent_28%)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-30 [background-image:linear-gradient(rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.08)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />

      <section className="animate-fade-up mx-auto w-full max-w-4xl overflow-hidden rounded-[28px] border border-white/10 bg-surface/85 shadow-2xl shadow-black/25 backdrop-blur" aria-labelledby="dashboard-heading">
        <div className="grid gap-8 p-6 sm:p-10 md:grid-cols-[auto_1fr] md:gap-10 md:p-12">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-sky/30 bg-sky/10 text-sky shadow-lg shadow-sky/10 sm:h-20 sm:w-20" aria-hidden="true">
            <GraduationCap size={36} strokeWidth={1.8} />
          </div>

          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-sky/20 bg-sky/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-sky">
              <ShieldCheck size={15} /> Your account is ready
            </p>
            <h1 id="dashboard-heading" className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
              Welcome to <span className="text-sky">GovtQuest!</span>
            </h1>
            <p className="mt-5 text-xl font-semibold text-ink sm:text-2xl">Hi, {displayName} <span role="img" aria-label="waving hand">👋</span></p>
            <p className="mt-3 text-base font-medium text-slate-300">You&apos;re successfully logged in.</p>
            <p className="mt-6 max-w-2xl text-base leading-7 text-muted">
              Your journey towards a government job starts here. Your personalized exam preparation experience will be available here.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-white/10 pt-6">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-gold">
                <BadgeCheck size={19} /> Login Successful
              </span>
              {email && <span className="text-sm text-slate-400">Signed in as {email}</span>}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
