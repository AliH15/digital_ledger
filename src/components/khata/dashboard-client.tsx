"use client";

import { useRouter } from "next/navigation";
import { Navbar } from "@/components/khata/navbar";
import { SummaryCards } from "@/components/khata/summary-cards";
import { CustomerDirectory } from "@/components/khata/customer-directory";
import { createCustomerAction } from "@/lib/actions/ledger";
import type { CustomerRecord, CustomerType, DashboardSummary } from "@/types/khata";

interface DashboardClientProps {
  businessName: string;
  userEmail: string;
  customers: CustomerRecord[];
  summary: DashboardSummary;
}

export function DashboardClient({
  businessName,
  userEmail,
  customers,
  summary,
}: DashboardClientProps) {
  const router = useRouter();

  const handleAddCustomer = async (input: {
    name: string;
    phone: string;
    type: CustomerType;
  }) => {
    const res = await createCustomerAction(input);
    if (!res.success) {
      throw new Error(res.error);
    }
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar businessName={businessName} userEmail={userEmail} />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <SummaryCards summary={summary} />
        <CustomerDirectory
          customers={customers}
          onAddCustomer={handleAddCustomer}
        />
      </main>
    </div>
  );
}
