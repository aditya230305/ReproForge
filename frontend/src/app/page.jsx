import Link from "next/link";
import { ArrowUpRight, BookOpen, Check, ChevronRight, Database, FileSearch, Shield, Terminal } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const workflow = [
  { number: "01", title: "Capture the incident", copy: "Create a durable investigation record with severity, status, and the context your team needs.", icon: FileSearch },
  { number: "02", title: "Bring evidence together", copy: "Keep traces, logs, requests, and notes attached to the same workspace-scoped record.", icon: Database },
  { number: "03", title: "Work toward a cause", copy: "Review evidence-grounded analysis and suggested reproduction steps alongside the source material.", icon: BookOpen },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[var(--canvas)] text-[var(--ink)]">
      <header className="border-b border-[var(--line)] bg-[var(--surface)]">
        <nav className="mx-auto flex h-[68px] max-w-[1320px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-3"><span className="rf-shell-mark grid h-9 w-9 place-items-center rounded-[10px] text-sm font-bold">R.</span><span className="text-sm font-semibold tracking-tight">ReproForge</span></Link>
          <div className="flex items-center gap-2"><ThemeToggle /><Link href="/login" className="rf-shell-muted rounded-md px-3 py-2 text-sm hover:text-[var(--ink)]">Sign in</Link><Link href="/register" className="rf-primary-button flex items-center gap-2 rounded-md px-3.5 py-2.5 text-sm font-semibold">Create account <ArrowUpRight size={15} /></Link></div>
        </nav>
      </header>

      <section className="mx-auto grid max-w-[1240px] items-center gap-14 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.02fr_.98fr] lg:gap-20 lg:py-28">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--muted)]"><span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" /> For engineering teams</div>
          <h1 className="max-w-2xl text-[clamp(2.7rem,6.3vw,5.2rem)] font-semibold leading-[1.02] tracking-[-.055em]">Turn production issues into <span className="text-[var(--accent)]">reproducible investigations.</span></h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-[var(--muted)] sm:text-lg sm:leading-8">Keep the incident, technical evidence, and next debugging steps connected from first report through resolution.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3"><Link href="/register" className="rf-primary-button inline-flex items-center gap-2 rounded-md px-5 py-3 text-sm font-semibold">Start an investigation <ChevronRight size={16} /></Link><Link href="/login" className="rounded-md border border-[var(--line)] bg-[var(--surface)] px-5 py-3 text-sm font-medium hover:bg-[var(--surface-raised)]">Sign in</Link></div>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-xs text-[var(--muted)]"><span className="flex items-center gap-2"><Check size={14} className="text-[var(--success)]" /> Workspace-scoped records</span><span className="flex items-center gap-2"><Check size={14} className="text-[var(--success)]" /> Traceable evidence</span><span className="flex items-center gap-2"><Check size={14} className="text-[var(--success)]" /> Human-reviewed analysis</span></div>
        </div>

        <div className="relative mx-auto w-full max-w-[600px]">
          <div className="absolute -inset-8 -z-10 rounded-full bg-[var(--accent)]/[.08] blur-3xl" />
          <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)] shadow-xl shadow-slate-900/10">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3"><div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[var(--warning)]"/><span className="text-xs text-[var(--muted)]">Investigation · INV-0248</span></div><span className="rf-badge-active rounded px-2 py-1 text-[10px] font-medium">Investigating</span></div>
            <div className="p-5 sm:p-7"><p className="text-[11px] uppercase tracking-[.14em] text-[var(--quiet)]">API Platform · Updated 12 minutes ago</p><h2 className="mt-3 text-xl font-semibold tracking-tight sm:text-2xl">Worker requests time out under load</h2><p className="mt-3 max-w-lg text-sm leading-6 text-[var(--muted)]">Requests begin to stall after the queue reaches capacity. The issue started after the latest connection pool change.</p>
              <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3"><div className="rounded-md border border-[var(--line)] bg-[var(--surface-raised)] p-3"><p className="text-[10px] uppercase tracking-wide text-[var(--muted)]">Severity</p><p className="mt-1.5 text-sm font-medium text-[var(--warning)]">High</p></div><div className="rounded-md border border-[var(--line)] bg-[var(--surface-raised)] p-3"><p className="text-[10px] uppercase tracking-wide text-[var(--muted)]">Evidence</p><p className="mt-1.5 text-sm font-medium">4 records</p></div><div className="rounded-md border border-[var(--line)] bg-[var(--surface-raised)] p-3"><p className="text-[10px] uppercase tracking-wide text-[var(--muted)]">Owner</p><p className="mt-1.5 text-sm font-medium">Platform team</p></div></div>
              <div className="mt-5 rounded-md border border-[var(--line)] bg-[var(--surface-raised)] p-4"><div className="flex items-center gap-2 text-xs font-medium"><Terminal size={14} className="text-[var(--accent)]" /> Latest evidence <span className="ml-auto text-[10px] font-normal text-[var(--muted)]">stack trace</span></div><pre className="mt-3 overflow-hidden text-ellipsis whitespace-pre text-xs leading-6 text-[var(--muted)]">PoolTimeout: timed out waiting for connection{ "\n" }at async acquire_connection (pool.py:184){ "\n" }at async handle_request (worker.py:62)</pre></div>
              <div className="mt-5 flex items-start gap-3 border-l-2 border-[var(--accent)] pl-3"><div><p className="text-xs font-medium">A clear trail from report to resolution.</p><p className="mt-1 text-xs leading-5 text-[var(--muted)]">Illustrative preview · your workspace shows live investigation data.</p></div></div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--line)] bg-[var(--surface)]">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-5 py-12 sm:px-8 md:grid-cols-3 md:gap-10 md:py-16">{workflow.map(({ number, title, copy, icon: Icon }) => <article key={number} className="relative"><div className="flex items-center justify-between"><span className="text-xs font-medium tabular-nums text-[var(--quiet)]">{number}</span><Icon size={19} strokeWidth={1.6} className="text-[var(--accent)]" /></div><h3 className="mt-6 text-base font-semibold">{title}</h3><p className="mt-2 max-w-sm text-sm leading-6 text-[var(--muted)]">{copy}</p></article>)}</div>
      </section>

      <footer className="mx-auto flex max-w-[1240px] flex-col gap-3 px-5 py-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between sm:px-8"><span>ReproForge · Engineering investigations, made traceable.</span><span className="flex items-center gap-2"><Shield size={13}/> Private, workspace-scoped records</span></footer>
    </main>
  );
}
