"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/khata/navbar";
import { CustomerLedgerView } from "@/components/khata/customer-ledger-view";
import {
  createTransactionAction,
  deleteCustomerAction,
  deleteTransactionAction,
  updateTransactionAction,
} from "@/lib/actions/ledger";
import { downloadCustomerStatementPdf } from "@/lib/export-pdf";
import type {
  BusinessRecord,
  CustomerRecord,
  TransactionRecord,
  TransactionType,
} from "@/types/khata";

interface CustomerLedgerClientProps {
  businesses: BusinessRecord[];
  activeBusiness: BusinessRecord;
  userEmail: string;
  customer: CustomerRecord;
  transactions: TransactionRecord[];
}

export function CustomerLedgerClient({
  businesses,
  activeBusiness,
  userEmail,
  customer,
  transactions,
}: CustomerLedgerClientProps) {
  const router = useRouter();
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleAddTransaction = async (input: {
    type: TransactionType;
    amount: number;
    date: string;
    note: string;
  }) => {
    const res = await createTransactionAction({
      customerId: customer.id,
      ...input,
    });
    if (!res.success) {
      throw new Error(res.error);
    }
    router.refresh();
  };

  const handleUpdateTransaction = async (input: {
    id: string;
    type: TransactionType;
    amount: number;
    date: string;
    note: string;
  }) => {
    const res = await updateTransactionAction({
      customerId: customer.id,
      ...input,
    });
    if (!res.success) {
      throw new Error(res.error);
    }
    router.refresh();
  };

  const handleDeleteTransaction = async (transactionId: string) => {
    const res = await deleteTransactionAction(transactionId);
    if (!res.success) {
      throw new Error(res.error);
    }
    router.refresh();
  };

  const handleDeleteCustomer = async () => {
    const res = await deleteCustomerAction(customer.id);
    if (!res.success) {
      throw new Error(res.error);
    }
    router.push("/");
    router.refresh();
  };

  const handleDownloadPdf = () => {
    try {
      setDownloadingPdf(true);
      downloadCustomerStatementPdf({
        businessName: activeBusiness.name,
        customer,
        transactions,
      });
      toast.success("Statement PDF downloaded");
    } catch {
      toast.error("Failed to generate PDF statement");
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar
        businesses={businesses}
        activeBusiness={activeBusiness}
        userEmail={userEmail}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <CustomerLedgerView
          customer={customer}
          transactions={transactions}
          businessName={activeBusiness.name}
          onAddTransaction={handleAddTransaction}
          onUpdateTransaction={handleUpdateTransaction}
          onDeleteTransaction={handleDeleteTransaction}
          onDeleteCustomer={handleDeleteCustomer}
          extraHeaderActions={
            <Button
              type="button"
              variant="outline"
              disabled={downloadingPdf}
              onClick={handleDownloadPdf}
              className="h-9 rounded-xl border-slate-200 bg-white px-3.5 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {downloadingPdf ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <FileDown className="size-4" />
              )}
              <span>Download Statement (PDF)</span>
            </Button>
          }
        />
      </main>
    </div>
  );
}
