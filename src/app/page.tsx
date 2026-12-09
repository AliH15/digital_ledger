import { Suspense } from "react";
import { DashboardClient } from "@/components/khata/dashboard-client";
import { DashboardSkeleton } from "@/components/khata/skeletons";
import { getDashboardData } from "@/lib/ledger-service";

async function DashboardLoader() {
  const { user, customers, summary } = await getDashboardData();

  return (
    <DashboardClient
      businessName={user.businessName}
      userEmail={user.email}
      customers={customers}
      summary={summary}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardLoader />
    </Suspense>
  );
}
