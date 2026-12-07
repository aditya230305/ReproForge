import "./globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { ThemeProvider } from "@/components/layout/ThemeProvider";

export const metadata = {
  title: "ReproForge — Investigation Workspace",
  description:
    "Organize software investigations and their supporting evidence in workspace-scoped projects.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#08090d] text-[#e2e8f0] font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
        <ThemeProvider><AuthProvider>{children}</AuthProvider></ThemeProvider>
      </body>
    </html>
  );
}
