import Link from "next/link";
import { Activity, ArrowRight, Check, FileStack, ShieldCheck, Sparkles, Terminal } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const steps = [
  { label: "Capture the issue", icon: Activity, tone: "blue" },
  { label: "Connect evidence", icon: FileStack, tone: "amber" },
  { label: "Review the leads", icon: Sparkles, tone: "violet" },
];

export function AuthFrame({ children, title, description }) {
  return (
    <main className="rf-auth-page min-h-screen px-4 pb-8 pt-5 text-[var(--ink)] sm:px-7 sm:pt-7">
      <header className="mx-auto flex w-full max-w-[1180px] items-center justify-between">
        <Link href="/" className="flex items-center gap-3" aria-label="ReproForge home">
          <span className="rf-shell-mark flex h-10 w-10 items-center justify-center rounded-[13px]"><Terminal className="h-5 w-5" /></span>
          <span><span className="block text-[15px] font-semibold tracking-[-.03em]">ReproForge</span><span className="block text-[10px] tracking-wide text-[var(--muted)]">INCIDENT WORKSPACE</span></span>
        </Link>
        <ThemeToggle />
      </header>

      <div className="rf-auth-layout mx-auto grid w-full max-w-[1180px] items-center gap-10 py-9 sm:py-14 lg:grid-cols-[1fr_.9fr] lg:gap-20 lg:py-16">
        <section className="rf-auth-story" aria-label="About ReproForge">
          <p className="rf-auth-eyebrow"><span className="rf-live-dot"/> YOUR INCIDENT WORKSPACE</p>
          <h2>Make the investigation easier to follow.</h2>
          <p className="rf-auth-story-copy">Keep what happened, what you observed, and what you want to check next in one workspace.</p>
          <div className="rf-auth-steps" aria-label="ReproForge workflow">
            {steps.map(({ label, icon: Icon, tone }, index) => <div className="rf-auth-step" key={label}><span className={`rf-auth-step-icon rf-tone-${tone}`}><Icon size={16}/></span><span className="rf-auth-step-label">{label}</span>{index < steps.length - 1 && <span className="rf-auth-step-arrow"><ArrowRight size={12}/></span>}</div>)}
          </div>
          <div className="rf-auth-quote"><span className="rf-auth-quote-mark">“</span><p>A useful lead starts with the evidence that supports it.</p><div><span><Check size={12}/></span><small>Suggestions stay reviewable. Your team decides what to do.</small></div></div>
          <div className="rf-auth-trust"><ShieldCheck size={14}/> Private, workspace-scoped investigations</div>
        </section>

        <section className="rf-auth-card" aria-labelledby="auth-title">
          <div className="rf-auth-card-glint" aria-hidden="true" />
          <p className="rf-auth-card-eyebrow">WELCOME TO REPROFORGE</p>
          <h1 id="auth-title">{title}</h1>
          <p className="rf-auth-description">{description}</p>
          <div className="rf-auth-content">{children}</div>
        </section>
      </div>

      <footer className="rf-auth-footer mx-auto flex w-full max-w-[1180px] items-center justify-between gap-4"><span>ReproForge · Engineering investigations, made traceable.</span><Link href="/" className="inline-flex items-center gap-1.5">Learn what ReproForge does <ArrowRight size={13}/></Link></footer>
    </main>
  );
}
