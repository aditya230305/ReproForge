import Link from "next/link";
import { Terminal } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export function AuthFrame({ children, title, description }) {
  return (
    <main className="min-h-screen bg-[#08090d] px-4 py-12 text-slate-100">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600">
            <Terminal className="h-5 w-5 text-white" />
          </span>
          <span className="font-semibold text-white">ReproForge</span>
        </Link>
        <ThemeToggle />
        </div>
        <section className="rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-6 shadow-xl sm:p-8">
          <h1 className="text-xl font-bold text-white">{title}</h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            {description}
          </p>
          <div className="mt-6">{children}</div>
        </section>
      </div>
    </main>
  );
}
