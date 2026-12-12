"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  getAuthenticatedContextOrNull,
  serializeBusiness,
  serializeCustomer,
  serializeTransaction,
} from "@/lib/ledger-service";
import type {
  BusinessRecord,
  CustomerRecord,
  CustomerType,
  TransactionRecord,
  TransactionType,
} from "@/types/khata";

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

async function recalculateCustomerBalanceTx(
  tx: Prisma.TransactionClient,
  customerId: string
): Promise<CustomerRecord> {
  const entries = await tx.transaction.findMany({
    where: { customerId },
    select: {
      type: true,
      amount: true,
      date: true,
    },
  });

  let balance = new Prisma.Decimal(0);
  let latestDate: Date | null = null;

  for (const entry of entries) {
    balance =
      entry.type === "GAVE"
        ? balance.plus(entry.amount)
        : balance.minus(entry.amount);

    if (!latestDate || entry.date > latestDate) {
      latestDate = entry.date;
    }
  }

  const updated = await tx.customer.update({
    where: { id: customerId },
    data: {
      netBalance: balance,
      lastTransactionAt: latestDate,
    },
  });

  return serializeCustomer(updated);
}

function parsePositiveDecimal(amount: number): Prisma.Decimal | null {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return new Prisma.Decimal(amount.toFixed(2));
}

function parseTransactionDate(dateStr: string): Date {
  const parsed = new Date(`${dateStr}T12:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export async function createBusinessAction(
  name: string
): Promise<ActionResult<BusinessRecord>> {
  try {
    const ctx = await getAuthenticatedContextOrNull();
    if (!ctx) {
      return { success: false, error: "Please sign in to create a business." };
    }

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      return {
        success: false,
        error: "Business name must be at least 2 characters.",
      };
    }

    const created = await prisma.$transaction(async (tx) => {
      const business = await tx.business.create({
        data: {
          userId: ctx.user.id,
          name: trimmed,
        },
      });
      await tx.user.update({
        where: { id: ctx.user.id },
        data: {
          activeBusinessId: business.id,
          businessName: business.name,
        },
      });
      return business;
    });

    revalidatePath("/");
    return { success: true, data: serializeBusiness(created) };
  } catch (error) {
    console.error("createBusinessAction error:", error);
    return { success: false, error: "Failed to create business." };
  }
}

export async function switchBusinessAction(
  businessId: string
): Promise<ActionResult<BusinessRecord>> {
  try {
    const ctx = await getAuthenticatedContextOrNull();
    if (!ctx) {
      return { success: false, error: "Unauthorized." };
    }

    const target = await prisma.business.findFirst({
      where: { id: businessId, userId: ctx.user.id },
    });

    if (!target) {
      return { success: false, error: "Business not found." };
    }

    await prisma.user.update({
      where: { id: ctx.user.id },
      data: {
        activeBusinessId: target.id,
        businessName: target.name,
      },
    });

    revalidatePath("/");
    return { success: true, data: serializeBusiness(target) };
  } catch (error) {
    console.error("switchBusinessAction error:", error);
    return { success: false, error: "Failed to switch business." };
  }
}

export async function renameBusinessAction(input: {
  businessId: string;
  name: string;
}): Promise<ActionResult<BusinessRecord>> {
  try {
    const ctx = await getAuthenticatedContextOrNull();
    if (!ctx) {
      return { success: false, error: "Unauthorized." };
    }

    const trimmed = input.name.trim();
    if (trimmed.length < 2) {
      return {
        success: false,
        error: "Business name must be at least 2 characters.",
      };
    }

    const existing = await prisma.business.findFirst({
      where: { id: input.businessId, userId: ctx.user.id },
    });

    if (!existing) {
      return { success: false, error: "Business not found." };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const business = await tx.business.update({
        where: { id: existing.id },
        data: { name: trimmed },
      });
      if (ctx.user.activeBusinessId === business.id) {
        await tx.user.update({
          where: { id: ctx.user.id },
          data: { businessName: trimmed },
        });
      }
      return business;
    });

    revalidatePath("/");
    return { success: true, data: serializeBusiness(updated) };
  } catch (error) {
    console.error("renameBusinessAction error:", error);
    return { success: false, error: "Failed to rename business." };
  }
}

export async function deleteBusinessAction(
  businessId: string
): Promise<ActionResult<{ nextActiveBusinessId: string }>> {
  try {
    const ctx = await getAuthenticatedContextOrNull();
    if (!ctx) {
      return { success: false, error: "Unauthorized." };
    }

    if (ctx.businesses.length <= 1) {
      return {
        success: false,
        error: "You must keep at least one business account.",
      };
    }

    const existing = await prisma.business.findFirst({
      where: { id: businessId, userId: ctx.user.id },
    });

    if (!existing) {
      return { success: false, error: "Business not found." };
    }

    const fallback = ctx.businesses.find((b) => b.id !== existing.id);
    if (!fallback) {
      return { success: false, error: "Cannot delete the only business." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.business.delete({ where: { id: existing.id } });
      if (ctx.user.activeBusinessId === existing.id) {
        await tx.user.update({
          where: { id: ctx.user.id },
          data: {
            activeBusinessId: fallback.id,
            businessName: fallback.name,
          },
        });
      }
    });

    revalidatePath("/");
    return { success: true, data: { nextActiveBusinessId: fallback.id } };
  } catch (error) {
    console.error("deleteBusinessAction error:", error);
    return { success: false, error: "Failed to delete business." };
  }
}

export async function createCustomerAction(input: {
  name: string;
  phone: string;
  type: CustomerType;
  businessId?: string;
}): Promise<ActionResult<CustomerRecord>> {
  try {
    const ctx = await getAuthenticatedContextOrNull();
    if (!ctx) {
      return { success: false, error: "Please sign in to add a contact." };
    }

    const targetBusinessId = input.businessId ?? ctx.activeBusiness.id;
    const ownsBusiness = ctx.businesses.some((b) => b.id === targetBusinessId);
    if (!ownsBusiness) {
      return { success: false, error: "Selected business not found." };
    }

    const name = input.name.trim();
    const phone = input.phone.trim();
    if (name.length < 2) {
      return {
        success: false,
        error: "Contact name must be at least 2 characters.",
      };
    }
    if (phone.replace(/[^\d]/g, "").length < 7) {
      return { success: false, error: "Please enter a valid phone number." };
    }

    const created = await prisma.customer.create({
      data: {
        userId: ctx.user.id,
        businessId: targetBusinessId,
        name,
        phone,
        type: input.type === "SUPPLIER" ? "SUPPLIER" : "CUSTOMER",
        netBalance: new Prisma.Decimal(0),
      },
    });

    revalidatePath("/");
    return { success: true, data: serializeCustomer(created) };
  } catch (error) {
    console.error("createCustomerAction error:", error);
    return {
      success: false,
      error: "Failed to save contact. Please try again.",
    };
  }
}

export async function deleteCustomerAction(
  customerId: string
): Promise<ActionResult<void>> {
  try {
    const ctx = await getAuthenticatedContextOrNull();
    if (!ctx) {
      return { success: false, error: "Unauthorized." };
    }

    const existing = await prisma.customer.findFirst({
      where: { id: customerId, userId: ctx.user.id },
      select: { id: true },
    });
    if (!existing) {
      return { success: false, error: "Contact not found." };
    }

    await prisma.customer.delete({
      where: { id: existing.id },
    });

    revalidatePath("/");
    return { success: true, data: undefined };
  } catch (error) {
    console.error("deleteCustomerAction error:", error);
    return { success: false, error: "Failed to delete contact." };
  }
}

export async function createTransactionAction(input: {
  customerId: string;
  type: TransactionType;
  amount: number;
  date: string;
  note: string;
}): Promise<ActionResult<{ transaction: TransactionRecord; customer: CustomerRecord }>> {
  try {
    const ctx = await getAuthenticatedContextOrNull();
    if (!ctx) {
      return {
        success: false,
        error: "Please sign in to record transactions.",
      };
    }

    const decimalAmount = parsePositiveDecimal(input.amount);
    if (!decimalAmount) {
      return { success: false, error: "Amount must be greater than zero." };
    }

    const txType: TransactionType = input.type === "GOT" ? "GOT" : "GAVE";
    const txDate = parseTransactionDate(input.date);
    const note =
      input.note.trim() ||
      (txType === "GAVE" ? "Udhaar given" : "Payment received");

    const result = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.findFirst({
        where: { id: input.customerId, userId: ctx.user.id },
        select: { id: true },
      });

      if (!customer) {
        throw new Error("CONTACT_NOT_FOUND");
      }

      const createdTx = await tx.transaction.create({
        data: {
          customerId: customer.id,
          type: txType,
          amount: decimalAmount,
          date: txDate,
          note,
        },
      });

      const updatedCustomer = await recalculateCustomerBalanceTx(tx, customer.id);

      return {
        transaction: serializeTransaction(createdTx),
        customer: updatedCustomer,
      };
    });

    revalidatePath("/");
    revalidatePath(`/customers/${input.customerId}`);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof Error && error.message === "CONTACT_NOT_FOUND") {
      return { success: false, error: "Contact not found or unauthorized." };
    }
    console.error("createTransactionAction error:", error);
    return { success: false, error: "Failed to save transaction entry." };
  }
}

export async function updateTransactionAction(input: {
  id: string;
  customerId: string;
  type: TransactionType;
  amount: number;
  date: string;
  note: string;
}): Promise<ActionResult<{ transaction: TransactionRecord; customer: CustomerRecord }>> {
  try {
    const ctx = await getAuthenticatedContextOrNull();
    if (!ctx) {
      return { success: false, error: "Unauthorized." };
    }

    const decimalAmount = parsePositiveDecimal(input.amount);
    if (!decimalAmount) {
      return { success: false, error: "Amount must be greater than zero." };
    }

    const txType: TransactionType = input.type === "GOT" ? "GOT" : "GAVE";
    const txDate = parseTransactionDate(input.date);
    const note =
      input.note.trim() ||
      (txType === "GAVE" ? "Udhaar given" : "Payment received");

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findFirst({
        where: {
          id: input.id,
          customerId: input.customerId,
          customer: { userId: ctx.user.id },
        },
        select: { id: true, customerId: true },
      });

      if (!existing) {
        throw new Error("ENTRY_NOT_FOUND");
      }

      const updatedTx = await tx.transaction.update({
        where: { id: existing.id },
        data: {
          type: txType,
          amount: decimalAmount,
          date: txDate,
          note,
        },
      });

      const updatedCustomer = await recalculateCustomerBalanceTx(
        tx,
        existing.customerId
      );

      return {
        transaction: serializeTransaction(updatedTx),
        customer: updatedCustomer,
      };
    });

    revalidatePath("/");
    revalidatePath(`/customers/${input.customerId}`);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof Error && error.message === "ENTRY_NOT_FOUND") {
      return { success: false, error: "Transaction entry not found." };
    }
    console.error("updateTransactionAction error:", error);
    return { success: false, error: "Failed to update transaction entry." };
  }
}

export async function deleteTransactionAction(
  transactionId: string
): Promise<ActionResult<{ customer: CustomerRecord }>> {
  try {
    const ctx = await getAuthenticatedContextOrNull();
    if (!ctx) {
      return { success: false, error: "Unauthorized." };
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findFirst({
        where: {
          id: transactionId,
          customer: { userId: ctx.user.id },
        },
        select: { id: true, customerId: true },
      });

      if (!existing) {
        throw new Error("ENTRY_NOT_FOUND");
      }

      await tx.transaction.delete({
        where: { id: existing.id },
      });

      const updatedCustomer = await recalculateCustomerBalanceTx(
        tx,
        existing.customerId
      );

      return { customer: updatedCustomer };
    });

    revalidatePath("/");
    revalidatePath(`/customers/${result.customer.id}`);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof Error && error.message === "ENTRY_NOT_FOUND") {
      return { success: false, error: "Transaction entry not found." };
    }
    console.error("deleteTransactionAction error:", error);
    return { success: false, error: "Failed to delete transaction entry." };
  }
}

export interface BackupCsvRow {
  customerName: string;
  phone: string;
  customerType: CustomerType;
  customerNetBalance: string;
  transactionDate: string;
  transactionType: string;
  amount: string;
  note: string;
}

export async function exportAllLedgerDataAction(
  businessId?: string
): Promise<ActionResult<{ businessName: string; rows: BackupCsvRow[] }>> {
  try {
    const ctx = await getAuthenticatedContextOrNull();
    if (!ctx) {
      return { success: false, error: "Please sign in to export your data." };
    }

    const targetBusiness =
      (businessId && ctx.businesses.find((b) => b.id === businessId)) ||
      ctx.activeBusiness;

    const customers = await prisma.customer.findMany({
      where: {
        userId: ctx.user.id,
        businessId: targetBusiness.id,
      },
      orderBy: [{ name: "asc" }],
      include: {
        transactions: {
          orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        },
      },
    });

    const rows: BackupCsvRow[] = [];

    for (const customer of customers) {
      if (customer.transactions.length === 0) {
        rows.push({
          customerName: customer.name,
          phone: customer.phone,
          customerType: customer.type,
          customerNetBalance: customer.netBalance.toFixed(2),
          transactionDate: "",
          transactionType: "",
          amount: "",
          note: "No transactions recorded",
        });
        continue;
      }

      for (const tx of customer.transactions) {
        rows.push({
          customerName: customer.name,
          phone: customer.phone,
          customerType: customer.type,
          customerNetBalance: customer.netBalance.toFixed(2),
          transactionDate: tx.date.toISOString().slice(0, 10),
          transactionType: tx.type === "GAVE" ? "GAVE (Udhaar)" : "GOT (Jama)",
          amount: tx.amount.toFixed(2),
          note: tx.note,
        });
      }
    }

    return {
      success: true,
      data: {
        businessName: targetBusiness.name,
        rows,
      },
    };
  } catch (error) {
    console.error("exportAllLedgerDataAction error:", error);
    return { success: false, error: "Failed to export ledger data." };
  }
}
