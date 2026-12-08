import Link from "next/link";
import { Terminal } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export function AuthFrame({ children, title, description }) {
  return (
    <main className="min-h-screen bg-[var(--canvas)] px-4 py-10 text-[var(--ink)] sm:py-14">
      <div className="mx-auto w-full max-w-[440px]">
        <div className="mb-8 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="rf-shell-mark flex h-9 w-9 items-center justify-center rounded-[10px]">
            <Terminal className="h-5 w-5" />
          </span>
          <span className="font-semibold">ReproForge</span>
        </Link>
        <ThemeToggle />
        </div>
        <section className="rf-dashboard-panel rounded-xl p-6 shadow-sm sm:p-9">
          <h1 className="text-[25px] font-semibold tracking-[-.035em]">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            {description}
          </p>
          <div className="mt-6">{children}</div>
        </section>
      </div>
    </main>
  );
}
