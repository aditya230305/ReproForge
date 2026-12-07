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
    <main className="min-h-screen overflow-hidden bg-[#111210] text-[#eeeee8]">
      <header className="border-b border-[#30312c]">
        <nav className="mx-auto flex h-[68px] max-w-[1320px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-[#c7ef71] text-sm font-bold text-[#222817]">R</span><span className="text-sm font-semibold tracking-tight">ReproForge</span></Link>
          <div className="flex items-center gap-2"><ThemeToggle /><Link href="/login" className="rounded-md px-3 py-2 text-sm text-[#aaa99f] hover:text-white">Sign in</Link><Link href="/register" className="flex items-center gap-2 rounded-md bg-[#c7ef71] px-3.5 py-2.5 text-sm font-semibold text-[#222817] hover:bg-[#d7f794]">Create account <ArrowUpRight size={15} /></Link></div>
        </nav>
      </header>

      <section className="mx-auto grid max-w-[1320px] items-center gap-14 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.02fr_.98fr] lg:gap-20 lg:py-28">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#41423b] px-3 py-1.5 text-xs text-[#c5c5bb]"><span className="h-1.5 w-1.5 rounded-full bg-[#c7ef71]" /> For engineering teams</div>
          <h1 className="max-w-2xl text-[clamp(2.7rem,6.3vw,5.35rem)] font-semibold leading-[1.02] tracking-[-.055em]">Make every bug <span className="text-[#c7ef71]">reproducible.</span></h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-[#aaa99f] sm:text-lg sm:leading-8">A focused workspace for software investigations. Keep the incident, evidence, and next debugging steps connected from first report to resolution.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3"><Link href="/register" className="inline-flex items-center gap-2 rounded-md bg-[#c7ef71] px-5 py-3 text-sm font-semibold text-[#222817] hover:bg-[#d7f794]">Start an investigation <ChevronRight size={16} /></Link><Link href="/login" className="rounded-md border border-[#41423b] px-5 py-3 text-sm font-medium text-[#dddcd3] hover:bg-[#20211d]">I already have an account</Link></div>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-xs text-[#9b9c91]"><span className="flex items-center gap-2"><Check size={14} className="text-[#c7ef71]" /> Workspace-scoped records</span><span className="flex items-center gap-2"><Check size={14} className="text-[#c7ef71]" /> Evidence stays attached</span><span className="flex items-center gap-2"><Check size={14} className="text-[#c7ef71]" /> Engineer-reviewed AI</span></div>
        </div>

        <div className="relative mx-auto w-full max-w-[600px]">
          <div className="absolute -inset-8 -z-10 rounded-full bg-[#c7ef71]/[.06] blur-3xl" />
          <div className="overflow-hidden rounded-xl border border-[#41423b] bg-[#191a17] shadow-2xl shadow-black/40">
            <div className="flex items-center justify-between border-b border-[#30312c] px-4 py-3"><div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#c7ef71]"/><span className="text-xs text-[#aaa99f]">Incident workspace</span></div><span className="rounded border border-[#41423b] px-2 py-1 text-[10px] uppercase tracking-wide text-[#c7ef71]">Investigating</span></div>
            <div className="p-5 sm:p-7"><p className="text-[11px] uppercase tracking-[.16em] text-[#85867b]">INV · 0248 / API PLATFORM</p><h2 className="mt-3 text-xl font-semibold tracking-tight sm:text-2xl">Worker requests time out under load</h2><p className="mt-3 max-w-lg text-sm leading-6 text-[#aaa99f]">Requests begin to stall after the queue reaches capacity. The issue started after the latest connection pool change.</p>
              <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3"><div className="rounded-md border border-[#30312c] bg-[#20211d] p-3"><p className="text-[10px] uppercase tracking-wide text-[#85867b]">Severity</p><p className="mt-1.5 text-sm font-medium text-[#efbd76]">High</p></div><div className="rounded-md border border-[#30312c] bg-[#20211d] p-3"><p className="text-[10px] uppercase tracking-wide text-[#85867b]">Evidence</p><p className="mt-1.5 text-sm font-medium">4 records</p></div><div className="rounded-md border border-[#30312c] bg-[#20211d] p-3"><p className="text-[10px] uppercase tracking-wide text-[#85867b]">Updated</p><p className="mt-1.5 text-sm font-medium">12 min ago</p></div></div>
              <div className="mt-5 rounded-md border border-[#30312c] bg-[#141512] p-4"><div className="flex items-center gap-2 text-xs font-medium"><Terminal size={14} className="text-[#c7ef71]" /> Latest evidence <span className="ml-auto text-[10px] font-normal text-[#85867b]">stack trace</span></div><pre className="mt-3 overflow-hidden text-ellipsis whitespace-pre text-xs leading-6 text-[#aaa99f]">PoolTimeout: timed out waiting for connection{ "\n" }at async acquire_connection (pool.py:184){ "\n" }at async handle_request (worker.py:62)</pre></div>
              <div className="mt-5 flex items-start gap-3 border-l-2 border-[#c7ef71] pl-3"><div><p className="text-xs font-medium">A clear trail from report to resolution.</p><p className="mt-1 text-xs leading-5 text-[#9b9c91]">This is an illustrative preview. Your workspace shows your actual investigation records.</p></div></div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#30312c] bg-[#191a17]">
        <div className="mx-auto grid max-w-[1320px] gap-8 px-5 py-12 sm:px-8 md:grid-cols-3 md:gap-10 md:py-16">{workflow.map(({ number, title, copy, icon: Icon }) => <article key={number} className="relative"><div className="flex items-center justify-between"><span className="text-xs font-medium tabular-nums text-[#77786e]">{number}</span><Icon size={19} strokeWidth={1.6} className="text-[#c7ef71]" /></div><h3 className="mt-6 text-base font-semibold">{title}</h3><p className="mt-2 max-w-sm text-sm leading-6 text-[#9b9c91]">{copy}</p></article>)}</div>
      </section>

      <footer className="mx-auto flex max-w-[1320px] flex-col gap-3 px-5 py-6 text-xs text-[#77786e] sm:flex-row sm:items-center sm:justify-between sm:px-8"><span>ReproForge · Engineering investigations, made traceable.</span><span className="flex items-center gap-2"><Shield size={13}/> Private, workspace-scoped records</span></footer>
    </main>
  );
}
