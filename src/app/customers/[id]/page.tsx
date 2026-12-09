"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, UserX } from "lucide-react";
import { Navbar } from "@/components/khata/navbar";
import { CustomerLedgerView } from "@/components/khata/customer-ledger-view";
import { useMockLedger } from "@/components/providers/mock-ledger-provider";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function CustomerDetailContent() {
  const params = useParams<{ id: string }>();
  const customerId = params?.id ?? "";
  const {
    businessName,
    getCustomerById,
    getTransactionsForCustomer,
    addTransaction,
    deleteTransaction,
    resetDemoData,
  } = useMockLedger();

  const customer = getCustomerById(customerId);
  const transactions = customer ? getTransactionsForCustomer(customer.id) : [];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar businessName={businessName} onResetDemo={resetDemoData} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {!customer ? (
          <Card className="border-slate-200 bg-white shadow-xs">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <UserX className="size-6" />
              </div>
              <h1 className="text-lg font-semibold text-slate-900">
                Contact not found
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                This customer or supplier record could not be located.
              </p>
              <Link
                href="/"
                className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                <ArrowLeft className="size-4" />
                Back to Dashboard
              </Link>
            </CardContent>
          </Card>
        ) : (
          <CustomerLedgerView
            customer={customer}
            transactions={transactions}
            businessName={businessName}
            onAddTransaction={(input) => {
              addTransaction({
                customerId: customer.id,
                ...input,
              });
            }}
            onDeleteTransaction={(txId) => {
              deleteTransaction(txId);
            }}
          />
        )}
      </main>
    </div>
  );
}

function CustomerDetailSkeleton() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <div className="h-16 border-b border-slate-200 bg-white" />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        <Skeleton className="h-8 w-44 rounded-lg" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </main>
    </div>
  );
}

export default function CustomerDetailPage() {
  return (
    <Suspense fallback={<CustomerDetailSkeleton />}>
      <CustomerDetailContent />
    </Suspense>
  );
}
