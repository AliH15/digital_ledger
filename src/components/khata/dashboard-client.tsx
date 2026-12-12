"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/khata/navbar";
import { SummaryCards } from "@/components/khata/summary-cards";
import { CustomerDirectory } from "@/components/khata/customer-directory";
import {
  createCustomerAction,
  exportAllLedgerDataAction,
} from "@/lib/actions/ledger";
import { downloadLedgerBackupCsv } from "@/lib/export-csv";
import type {
  BusinessRecord,
  CustomerRecord,
  CustomerType,
  DashboardSummary,
} from "@/types/khata";

interface DashboardClientProps {
  businesses: BusinessRecord[];
  activeBusiness: BusinessRecord;
  userEmail: string;
  customers: CustomerRecord[];
  summary: DashboardSummary;
}

export function DashboardClient({
  businesses,
  activeBusiness,
  userEmail,
  customers,
  summary,
}: DashboardClientProps) {
  const router = useRouter();
  const [exportingCsv, setExportingCsv] = useState(false);

  const handleAddCustomer = async (input: {
    name: string;
    phone: string;
    type: CustomerType;
  }) => {
    const res = await createCustomerAction({
      ...input,
      businessId: activeBusiness.id,
    });
    if (!res.success) {
      throw new Error(res.error);
    }
    router.refresh();
  };

  const handleExportCsv = async () => {
    try {
      setExportingCsv(true);
      const res = await exportAllLedgerDataAction(activeBusiness.id);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      if (res.data.rows.length === 0) {
        toast.info("No contacts or transactions to export for this business yet.");
        return;
      }
      downloadLedgerBackupCsv(res.data);
      toast.success("CSV backup downloaded");
    } catch {
      toast.error("Failed to export CSV backup");
    } finally {
      setExportingCsv(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar
        businesses={businesses}
        activeBusiness={activeBusiness}
        userEmail={userEmail}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <SummaryCards summary={summary} />
        <CustomerDirectory
          customers={customers}
          onAddCustomer={handleAddCustomer}
          headerActions={
            <Button
              type="button"
              variant="outline"
              disabled={exportingCsv}
              onClick={handleExportCsv}
              className="h-10 rounded-xl border-slate-200 bg-white px-3.5 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {exportingCsv ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Download className="size-4" />
              )}
              <span>Export All Data (CSV)</span>
            </Button>
          }
        />
      </main>
    </div>
  );
}
