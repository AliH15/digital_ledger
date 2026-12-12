import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import type {
  BusinessRecord,
  CustomerRecord,
  DashboardSummary,
  TransactionRecord,
} from "@/types/khata";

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

export async function getAuthenticatedContextOrNull() {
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

  let businesses = await prisma.business.findMany({
    where: { userId: dbUser.id },
    orderBy: [{ createdAt: "asc" }],
  });

  if (businesses.length === 0) {
    const initialBusiness = await prisma.$transaction(async (tx) => {
      const created = await tx.business.create({
        data: {
          userId: dbUser.id,
          name: dbUser.businessName || defaultBusinessName,
        },
      });
      await tx.user.update({
        where: { id: dbUser.id },
        data: { activeBusinessId: created.id },
      });
      return created;
    });
    businesses = [initialBusiness];
    dbUser.activeBusinessId = initialBusiness.id;
  }

  const activeBusiness =
    businesses.find((b) => b.id === dbUser.activeBusinessId) ?? businesses[0];

  if (dbUser.activeBusinessId !== activeBusiness.id) {
    await prisma.user.update({
      where: { id: dbUser.id },
      data: {
        activeBusinessId: activeBusiness.id,
        businessName: activeBusiness.name,
      },
    });
  }

  return {
    user: {
      id: dbUser.id,
      email: dbUser.email,
      activeBusinessId: activeBusiness.id,
    },
    businesses: businesses.map(serializeBusiness),
    activeBusiness: serializeBusiness(activeBusiness),
  };
}

export async function requireAuthenticatedContext() {
  const ctx = await getAuthenticatedContextOrNull();
  if (!ctx) {
    redirect("/login");
  }
  return ctx;
}

export async function getDashboardData() {
  const ctx = await requireAuthenticatedContext();

  const dbCustomers = await prisma.customer.findMany({
    where: {
      userId: ctx.user.id,
      businessId: ctx.activeBusiness.id,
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
    user: ctx.user,
    businesses: ctx.businesses,
    activeBusiness: ctx.activeBusiness,
    customers,
    summary,
  };
}

export async function getCustomerLedgerData(customerId: string) {
  const ctx = await requireAuthenticatedContext();

  const dbCustomer = await prisma.customer.findFirst({
    where: {
      id: customerId,
      userId: ctx.user.id,
    },
    include: {
      business: true,
    },
  });

  if (!dbCustomer) {
    return {
      user: ctx.user,
      businesses: ctx.businesses,
      activeBusiness: ctx.activeBusiness,
      customer: null,
      transactions: [] as TransactionRecord[],
    };
  }

  const dbTransactions = await prisma.transaction.findMany({
    where: { customerId: dbCustomer.id },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });

  return {
    user: ctx.user,
    businesses: ctx.businesses,
    activeBusiness: serializeBusiness(dbCustomer.business),
    customer: serializeCustomer(dbCustomer),
    transactions: dbTransactions.map(serializeTransaction),
  };
}
