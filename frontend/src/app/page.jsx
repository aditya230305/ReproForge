import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  CircleDot,
  ClipboardList,
  Code2,
  FileStack,
  GitBranch,
  Layers3,
  LockKeyhole,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
  TriangleAlert,
} from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const workflow = [
  {
    number: "01",
    title: "Open an investigation",
    copy: "Give the incident a clear owner, severity, status, and a durable home for the work.",
    icon: TriangleAlert,
    tone: "amber",
  },
  {
    number: "02",
    title: "Attach what you observed",
    copy: "Bring logs, traces, requests, code snippets, and notes together as evidence.",
    icon: FileStack,
    tone: "blue",
  },
  {
    number: "03",
    title: "Review the next lead",
    copy: "Use AI analysis to organize the evidence into hypotheses and reproduction guidance.",
    icon: Activity,
    tone: "violet",
  },
];

const evidence = [
  { label: "Request trace", detail: "POST /v1/jobs · 504", icon: GitBranch, tone: "blue" },
  { label: "Worker log", detail: "pool wait exceeded", icon: Terminal, tone: "amber" },
  { label: "Code note", detail: "connection pool change", icon: Code2, tone: "violet" },
];

export default function LandingPage() {
  return (
    <main className="rf-landing min-h-screen overflow-hidden bg-[var(--canvas)] text-[var(--ink)]">
      <header className="rf-landing-header sticky top-0 z-30 border-b border-[var(--line)]">
        <nav aria-label="Main navigation" className="mx-auto flex h-[72px] max-w-[1320px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="ReproForge home">
            <span className="rf-shell-mark grid h-10 w-10 place-items-center rounded-[13px]"><Terminal size={20} strokeWidth={2.1} /></span>
            <span><span className="block text-[15px] font-semibold tracking-[-.03em]">ReproForge</span><span className="hidden text-[10px] tracking-wide text-[var(--muted)] sm:block">INCIDENT WORKSPACE</span></span>
          </Link>
          <div className="hidden items-center gap-7 md:flex">
            <a href="#workflow" className="rf-landing-nav-link">How it works</a>
            <a href="#evidence" className="rf-landing-nav-link">Evidence</a>
            <a href="#analysis" className="rf-landing-nav-link">Analysis</a>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link href="/login" className="rf-landing-signin rounded-lg px-3 py-2.5 text-sm font-medium">Sign in</Link>
            <Link href="/register" className="rf-primary-button inline-flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-semibold sm:px-4">Create account <ArrowUpRight size={15} /></Link>
          </div>
        </nav>
      </header>

      <section className="rf-hero relative mx-auto grid max-w-[1320px] items-center gap-14 px-5 py-16 sm:px-8 sm:py-24 lg:min-h-[680px] lg:grid-cols-[.92fr_1.08fr] lg:gap-12 lg:py-20">
        <div className="relative z-10 max-w-[600px]">
          <div className="rf-eyebrow-pill mb-7 inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[11px] font-semibold tracking-[.04em]"><span className="rf-live-dot" /> A clearer path from alert to answer</div>
          <h1 className="max-w-[620px] text-[clamp(3rem,6.2vw,5.65rem)] font-semibold leading-[.99] tracking-[-.07em]">Make the next incident <span className="rf-hero-accent">easier to explain.</span></h1>
          <p className="mt-7 max-w-[510px] text-base leading-7 text-[var(--muted)] sm:text-[18px] sm:leading-8">ReproForge gives engineering teams one place to capture a software issue, connect its evidence, and review useful debugging leads without losing the source context.</p>
          <div className="mt-9 flex flex-wrap items-center gap-3"><Link href="/register" className="rf-primary-button inline-flex items-center gap-2 rounded-lg px-5 py-3.5 text-sm font-semibold shadow-md">Create your workspace <ArrowRight size={16} /></Link><a href="#workflow" className="rf-secondary-button inline-flex items-center gap-2 rounded-lg px-5 py-3.5 text-sm font-medium">See how it works <ChevronRight size={15} /></a></div>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2.5 text-xs text-[var(--muted)]"><span className="flex items-center gap-2"><LockKeyhole size={13} className="text-[var(--success)]" /> Private workspaces</span><span className="flex items-center gap-2"><ShieldCheck size={14} className="text-[var(--success)]" /> You stay in control</span></div>
        </div>

        <div className="rf-hero-art relative mx-auto w-full max-w-[710px]" aria-label="Illustrative ReproForge investigation workspace">
          <div className="rf-art-glow" aria-hidden="true" />
          <div className="rf-art-orbit rf-art-orbit-one" aria-hidden="true" />
          <div className="rf-art-orbit rf-art-orbit-two" aria-hidden="true" />
          <div className="rf-workspace-window">
            <div className="rf-window-topbar"><div className="flex items-center gap-2"><span className="rf-window-dot"/><span className="rf-window-dot"/><span className="rf-window-dot"/></div><span className="rf-window-title">REPROFORGE / INVESTIGATIONS</span><span className="rf-window-avatar">AK</span></div>
            <div className="rf-window-content">
              <aside className="rf-window-sidebar" aria-label="Workspace preview navigation"><div className="rf-preview-brand"><span className="rf-preview-brand-icon"><Terminal size={13}/></span><span>Workspace</span></div><div className="rf-preview-nav-item rf-preview-nav-selected"><CircleDot size={13}/> Investigations</div><div className="rf-preview-nav-item"><Search size={13}/> Search records</div><div className="rf-preview-nav-item"><Layers3 size={13}/> Knowledge</div><div className="rf-preview-workspace"><span className="rf-preview-avatar">AK</span><span>Personal workspace</span></div></aside>
              <div className="rf-window-main">
                <div className="rf-preview-heading"><div><span className="rf-preview-kicker">INVESTIGATION · RF-0248</span><h2>Worker requests time out under load</h2></div><span className="rf-status-chip"><span/> Investigating</span></div>
                <p className="rf-preview-subtitle">Requests stall as the queue fills after a connection pool change.</p>
                <div className="rf-preview-meta"><span><small>SEVERITY</small><strong className="rf-severity-high">High</strong></span><span><small>EVIDENCE</small><strong>03 records</strong></span><span><small>UPDATED</small><strong>Just now</strong></span></div>
                <div className="rf-preview-evidence-head"><span><FileStack size={14}/> Evidence trail</span><span>3 items <ChevronRight size={12}/></span></div>
                <div className="rf-preview-evidence-list">{evidence.map(({ label, detail, icon: Icon, tone }) => <div className="rf-preview-evidence" key={label}><span className={`rf-evidence-icon rf-tone-${tone}`}><Icon size={13}/></span><span className="rf-evidence-copy"><strong>{label}</strong><small>{detail}</small></span><Check size={13} className="rf-evidence-check"/></div>)}</div>
                <div className="rf-preview-analysis"><div className="rf-analysis-title"><span><Sparkles size={14}/> Evidence-grounded analysis</span><span className="rf-analysis-model">GROQ · COMPLETED</span></div><p>Pool exhaustion may be related to longer waits during job bursts.</p><div className="rf-analysis-foot"><span>Hypothesis · medium confidence</span><span>View details <ArrowUpRight size={11}/></span></div></div>
              </div>
            </div>
          </div>
          <div className="rf-float-card rf-float-card-evidence"><span className="rf-float-icon rf-tone-amber"><Terminal size={15}/></span><span><strong>Signal connected</strong><small>Log → investigation</small></span><Check size={13} className="rf-evidence-check"/></div>
          <div className="rf-float-card rf-float-card-analysis"><span className="rf-float-icon rf-tone-violet"><Sparkles size={15}/></span><span><strong>Next lead, in context</strong><small>Source evidence stays close</small></span></div>
          <div className="rf-art-caption"><span className="rf-caption-line"/> A workspace preview · sample content</div>
        </div>
      </section>

      <section className="rf-capability-band" aria-label="What ReproForge helps with"><div className="mx-auto grid max-w-[1320px] gap-0 px-5 sm:px-8 md:grid-cols-3"><div className="rf-capability"><span className="rf-capability-icon rf-tone-blue"><ClipboardList size={17}/></span><span><strong>Keep the incident legible</strong><small>One record for the evolving investigation</small></span></div><div className="rf-capability"><span className="rf-capability-icon rf-tone-amber"><FileStack size={17}/></span><span><strong>Keep evidence attached</strong><small>Logs, traces, requests, and notes together</small></span></div><div className="rf-capability"><span className="rf-capability-icon rf-tone-violet"><Sparkles size={17}/></span><span><strong>Keep people in control</strong><small>Suggestions are reviewable, never auto-applied</small></span></div></div></section>

      <section id="evidence" className="rf-section mx-auto grid max-w-[1320px] items-center gap-14 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[.85fr_1.15fr] lg:gap-24">
        <div><p className="rf-section-kicker"><span>01</span> · CONTEXT THAT STAYS TOGETHER</p><h2 className="rf-section-title">A bug report is a beginning, not the whole story.</h2><p className="rf-section-copy">The useful details tend to land in different places: a log line here, a request there, a teammate’s observation somewhere else. Attach those details to one investigation so the trail remains readable as the work moves forward.</p><ul className="rf-check-list"><li><Check size={15}/> Add text evidence with a source and type</li><li><Check size={15}/> Find records across your workspace</li><li><Check size={15}/> Keep status and severity visible</li></ul><Link href="/register" className="rf-text-link">Start with an investigation <ArrowRight size={15}/></Link></div>
        <div className="rf-evidence-board"><div className="rf-board-header"><span><span className="rf-board-status"/> EVIDENCE BOARD</span><span>INCIDENT RF-0248</span></div><div className="rf-board-main"><div className="rf-board-incident"><div className="rf-board-alert"><TriangleAlert size={17}/></div><div><small>INVESTIGATION</small><strong>Worker requests time out under load</strong><span>Open · High severity</span></div><span className="rf-board-count">03</span></div><div className="rf-board-connector"/><div className="rf-board-evidence-grid">{evidence.map(({ label, detail, icon: Icon, tone }, index) => <article key={label} className={`rf-board-evidence rf-board-evidence-${index + 1}`}><span className={`rf-board-evidence-icon rf-tone-${tone}`}><Icon size={16}/></span><span><small>{index === 0 ? "API REQUEST" : index === 1 ? "APPLICATION LOG" : "CODE CONTEXT"}</small><strong>{label}</strong><span>{detail}</span></span><span className="rf-board-linked"><Check size={11}/> linked</span></article>)}</div><div className="rf-board-note"><span className="rf-board-note-line"/><span>One case. Source details still attached.</span><span className="rf-board-note-check"><Check size={13}/></span></div></div><div className="rf-board-foot"><span><LockKeyhole size={12}/> Workspace-scoped</span><span>Illustrative sample data</span></div></div>
      </section>

      <section id="workflow" className="rf-workflow-section"><div className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 sm:py-24"><div className="rf-workflow-intro"><div><p className="rf-section-kicker"><span>02</span> · A PRACTICAL WORKFLOW</p><h2 className="rf-section-title max-w-[650px]">From “something broke” to “here’s what we know.”</h2></div><p className="rf-section-copy max-w-[390px]">Less scattered context. A more useful handoff. A clearer record of what the team has actually observed.</p></div><div className="rf-workflow-steps">{workflow.map(({ number, title, copy, icon: Icon, tone }, index) => <article className={`rf-step-card rf-step-${tone}`} key={number}><div className="rf-step-top"><span className="rf-step-number">{number}</span><span className="rf-step-icon"><Icon size={20}/></span></div><div className="rf-step-spine"><span/><span/><span/></div><h3>{title}</h3><p>{copy}</p><span className="rf-step-output">{index === 0 ? "Structured incident record" : index === 1 ? "Traceable evidence trail" : "Reviewable debugging leads"}</span></article>)}</div></div></section>

      <section id="analysis" className="rf-analysis-section mx-auto max-w-[1320px] px-5 py-20 sm:px-8 sm:py-28"><div className="rf-analysis-banner"><div className="rf-analysis-copy"><p className="rf-section-kicker"><span>03</span> · USEFUL, WITH BOUNDARIES</p><h2 className="rf-section-title">AI can help organize the evidence. Your team owns the conclusion.</h2><p className="rf-section-copy">ReproForge turns the material you add into a summary, root-cause hypotheses, debugging steps, and reproduction guidance. Each suggestion stays beside its references so a person can assess it.</p><div className="rf-analysis-points"><span><Check size={14}/> Evidence references stay visible</span><span><Check size={14}/> Suggested fixes are not applied</span><span><Check size={14}/> Test cases are not executed</span></div><Link href="/register" className="rf-analysis-button">Explore your workspace <ArrowRight size={15}/></Link></div><div className="rf-analysis-report"><div className="rf-report-top"><span><Sparkles size={14}/> INVESTIGATION SUMMARY</span><span className="rf-report-tag">ADVISORY</span></div><div className="rf-report-summary"><small>EXECUTIVE SUMMARY</small><p>Connection pool waits may contribute to worker timeouts during request bursts.</p></div><div className="rf-report-divider"/><div className="rf-report-hypothesis"><span className="rf-hypothesis-mark">H1</span><span><small>ROOT-CAUSE HYPOTHESIS</small><strong>Pool saturation under burst load</strong><span>Medium confidence · linked to 2 evidence items</span></span><span className="rf-report-confidence">MEDIUM</span></div><div className="rf-report-action"><span className="rf-action-number">01</span><span>Compare pool wait time with request volume during the affected window.</span><ArrowRight size={14}/></div><div className="rf-report-source"><BookOpen size={12}/> References: request trace, worker log <span>Review before acting</span></div></div></div></section>

      <section className="rf-final-cta mx-auto max-w-[1320px] px-5 pb-20 sm:px-8 sm:pb-24"><div className="rf-cta-inner"><div><p className="rf-section-kicker"><span>READY WHEN YOU ARE</span></p><h2>Give the next incident a better home.</h2><p>Create a workspace and keep the investigation, evidence, and next steps in view.</p></div><Link href="/register" className="rf-primary-button inline-flex shrink-0 items-center gap-2 rounded-lg px-5 py-3.5 text-sm font-semibold">Create a free account <ArrowUpRight size={15}/></Link></div></section>

      <footer className="rf-landing-footer"><div className="mx-auto flex max-w-[1320px] flex-col gap-4 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8"><Link href="/" className="flex items-center gap-2 text-sm font-semibold"><span className="rf-shell-mark grid h-7 w-7 place-items-center rounded-lg"><Terminal size={14}/></span> ReproForge</Link><p>Engineering investigations, made traceable.</p><div className="flex items-center gap-2"><ShieldCheck size={13}/> Workspace-scoped records</div></div></footer>
    </main>
  );
}
