import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, UserX } from "lucide-react";
import { Navbar } from "@/components/khata/navbar";
import { CustomerLedgerClient } from "@/components/khata/customer-ledger-client";
import { LedgerSkeleton } from "@/components/khata/skeletons";
import { getCustomerLedgerData } from "@/lib/ledger-service";
import { Card, CardContent } from "@/components/ui/card";

interface CustomerDetailPageProps {
  params: Promise<{ id: string }>;
}

async function CustomerDetailLoader({ params }: CustomerDetailPageProps) {
  const { id } = await params;
  const { user, businesses, activeBusiness, customer, transactions } =
    await getCustomerLedgerData(id);

  if (!customer) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
        <Navbar
          businesses={businesses}
          activeBusiness={activeBusiness}
          userEmail={user.email}
        />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <Card className="border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                <UserX className="size-6" />
              </div>
              <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                Contact not found
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                This customer or supplier record could not be located in your account.
              </p>
              <Link
                href="/"
                className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700"
              >
                <ArrowLeft className="size-4" />
                Back to Dashboard
              </Link>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <CustomerLedgerClient
      businesses={businesses}
      activeBusiness={activeBusiness}
      userEmail={user.email}
      customer={customer}
      transactions={transactions}
    />
  );
}

export default function CustomerDetailPage(props: CustomerDetailPageProps) {
  return (
    <Suspense fallback={<LedgerSkeleton />}>
      <CustomerDetailLoader {...props} />
    </Suspense>
  );
}
