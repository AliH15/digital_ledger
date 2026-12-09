import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { MockLedgerProvider } from "@/components/providers/mock-ledger-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "KhataFlow — Digital Khata & Business Ledger",
  description:
    "Modern mobile-first digital khata ledger to track Udhaar, Jama, customer balances, and WhatsApp payment reminders.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <MockLedgerProvider>{children}</MockLedgerProvider>
        <Toaster position="top-right" richColors theme="light" />
      </body>
    </html>
  );
}
