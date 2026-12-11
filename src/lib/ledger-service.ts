import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import type {
  BusinessRecord,
  CustomerRecord,
  DashboardSummary,
  TransactionRecord,
} from "@/types/khata";

export const ACTIVE_BUSINESS_COOKIE = "khataflow_active_business";

export async function getAuthenticatedUserOrNull() {
  const supabase = await createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) return null;

  const defaultBusinessName =
    typeof user.user_metadata?.business_name === "string" &&
    user.user_metadata.business_name.trim()
      ? user.user_metadata.business_name.trim()
      : typeof user.user_metadata?.full_name === "string" &&
        user.user_metadata.full_name.trim()
      ? `${user.user_metadata.full_name.trim()}'s Khata`
      : "My Khata Business";

  const dbUser = await prisma.user.upsert({
    where: { id: user.id },
    update: { email: user.email },
    create: {
      id: user.id,
      email: user.email,
      businessName: defaultBusinessName,
    },
  });

  return dbUser;
}

export async function requireAuthenticatedUser() {
  const user = await getAuthenticatedUserOrNull();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export function serializeBusiness(b: {
  id: string;
  name: string;
  createdAt: Date;
}): BusinessRecord {
  return {
    id: b.id,
    name: b.name,
    createdAt: b.createdAt.toISOString(),
  };
}

export function serializeCustomer(c: {
  id: string;
  businessId: string;
  name: string;
  phone: string;
  type: "CUSTOMER" | "SUPPLIER";
  netBalance: { toFixed: (digits: number) => string };
  lastTransactionAt: Date | null;
  createdAt: Date;
}): CustomerRecord {
  return {
    id: c.id,
    businessId: c.businessId,
    name: c.name,
    phone: c.phone,
    type: c.type,
    netBalance: c.netBalance.toFixed(2),
    lastTransactionAt: c.lastTransactionAt
      ? c.lastTransactionAt.toISOString().slice(0, 10)
      : null,
    createdAt: c.createdAt.toISOString(),
  };
}

export function serializeTransaction(tx: {
  id: string;
  customerId: string;
  type: "GAVE" | "GOT";
  amount: { toFixed: (digits: number) => string };
  date: Date;
  note: string;
  createdAt: Date;
}): TransactionRecord {
  return {
    id: tx.id,
    customerId: tx.customerId,
    type: tx.type,
    amount: tx.amount.toFixed(2),
    date: tx.date.toISOString().slice(0, 10),
    note: tx.note,
    createdAt: tx.createdAt.toISOString(),
  };
}

export async function resolveUserBusinesses(user: {
  id: string;
  email: string;
  businessName: string;
  activeBusinessId: string | null;
}) {
  let businesses = await prisma.business.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });

  if (businesses.length === 0) {
    const created = await prisma.$transaction(async (tx) => {
      const biz = await tx.business.create({
        data: {
          userId: user.id,
          name: user.businessName || "My Khata Business",
        },
      });
      await tx.user.update({
        where: { id: user.id },
        data: { activeBusinessId: biz.id },
      });
      return biz;
    });
    businesses = [created];
  }

  const cookieStore = await cookies();
  const cookieBizId = cookieStore.get(ACTIVE_BUSINESS_COOKIE)?.value;

  const activeBusiness =
    businesses.find((b) => b.id === cookieBizId) ??
    businesses.find((b) => b.id === user.activeBusinessId) ??
    businesses[0];

  return {
    businesses: businesses.map(serializeBusiness),
    activeBusiness: serializeBusiness(activeBusiness),
  };
}

export async function getDashboardData() {
  const user = await requireAuthenticatedUser();
  const { businesses, activeBusiness } = await resolveUserBusinesses(user);

  const dbCustomers = await prisma.customer.findMany({
    where: {
      userId: user.id,
      businessId: activeBusiness.id,
    },
    orderBy: [{ lastTransactionAt: "desc" }, { createdAt: "desc" }],
  });

  const customers = dbCustomers.map(serializeCustomer);

  let getCents = 0;
  let giveCents = 0;
  for (const c of customers) {
    const cents = Math.round(Number.parseFloat(c.netBalance) * 100);
    if (cents > 0) getCents += cents;
    else if (cents < 0) giveCents += Math.abs(cents);
  }

  const summary: DashboardSummary = {
    totalYouWillGet: getCents / 100,
    totalYouWillGive: giveCents / 100,
    netBalance: (getCents - giveCents) / 100,
    totalContacts: customers.length,
  };

  return {
    user: {
      id: user.id,
      email: user.email,
    },
    businesses,
    activeBusiness,
    customers,
    summary,
  };
}

export async function getCustomerLedgerData(customerId: string) {
  const user = await requireAuthenticatedUser();
  const { businesses, activeBusiness } = await resolveUserBusinesses(user);

  const dbCustomer = await prisma.customer.findFirst({
    where: {
      id: customerId,
      userId: user.id,
    },
  });

  if (!dbCustomer) {
    return {
      user: {
        id: user.id,
        email: user.email,
      },
      businesses,
      activeBusiness,
      customer: null,
      transactions: [] as TransactionRecord[],
    };
  }

  const customerBusiness =
    businesses.find((b) => b.id === dbCustomer.businessId) ?? activeBusiness;

  const dbTransactions = await prisma.transaction.findMany({
    where: { customerId: dbCustomer.id },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });

  return {
    user: {
      id: user.id,
      email: user.email,
    },
    businesses,
    activeBusiness: customerBusiness,
    customer: serializeCustomer(dbCustomer),
    transactions: dbTransactions.map(serializeTransaction),
  };
}
