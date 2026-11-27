import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MediVaani — Multilingual Voice-First Patient Intake Assistant",
  description:
    "AI-powered multilingual patient intake assistant supporting Tamil-English, Hindi, and English voice consultations with structured clinical summaries.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gradient-to-b from-brand-50 via-white to-teal-50/40 font-sans text-slate-900">
        {children}
      </body>
    </html>
  );
}
