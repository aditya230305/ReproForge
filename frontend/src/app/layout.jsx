import "./globals.css";

export const metadata = {
  title: "ReproForge — AI-Powered Bug Investigation & Reproduction Platform",
  description:
    "Turn application failures into actionable investigations with AI-powered root cause analysis, reproducible test cases, and suggested fixes.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#08090d] text-[#e2e8f0] font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
        {children}
      </body>
    </html>
  );
}
