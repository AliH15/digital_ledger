"use client";

import { Navbar } from "@/components/khata/navbar";
import { SummaryCards } from "@/components/khata/summary-cards";
import { CustomerDirectory } from "@/components/khata/customer-directory";
import { useMockLedger } from "@/components/providers/mock-ledger-provider";

export default function DashboardPage() {
  const {
    customers,
    summary,
    businessName,
    addCustomer,
    resetDemoData,
  } = useMockLedger();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar businessName={businessName} onResetDemo={resetDemoData} />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <SummaryCards summary={summary} />
        <CustomerDirectory
          customers={customers}
          onAddCustomer={(input) => {
            addCustomer(input);
          }}
        />
      </main>
    </div>
  );
}
