"use client";

import React, {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import { INITIAL_MOCK_CUSTOMERS, INITIAL_MOCK_TRANSACTIONS } from "@/lib/mock-data";
import type {
  CustomerRecord,
  CustomerType,
  DashboardSummary,
  TransactionRecord,
  TransactionType,
} from "@/types/khata";

interface AddCustomerInput {
  name: string;
  phone: string;
  type: CustomerType;
}

interface AddTransactionInput {
  customerId: string;
  type: TransactionType;
  amount: number;
  date: string;
  note: string;
}

interface LedgerSnapshot {
  customers: CustomerRecord[];
  transactions: TransactionRecord[];
}

interface MockLedgerContextValue {
  customers: CustomerRecord[];
  transactions: TransactionRecord[];
  summary: DashboardSummary;
  businessName: string;
  addCustomer: (input: AddCustomerInput) => CustomerRecord;
  addTransaction: (input: AddTransactionInput) => TransactionRecord;
  deleteTransaction: (transactionId: string) => void;
  getCustomerById: (id: string) => CustomerRecord | undefined;
  getTransactionsForCustomer: (customerId: string) => TransactionRecord[];
  resetDemoData: () => void;
}

const STORAGE_KEY = "khataflow_mock_ledger_v1";

const SERVER_SNAPSHOT: LedgerSnapshot = {
  customers: INITIAL_MOCK_CUSTOMERS,
  transactions: INITIAL_MOCK_TRANSACTIONS,
};

let clientSnapshot: LedgerSnapshot | null = null;
const listeners = new Set<() => void>();

function loadClientSnapshot(): LedgerSnapshot {
  if (clientSnapshot) return clientSnapshot;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LedgerSnapshot>;
      if (Array.isArray(parsed.customers) && Array.isArray(parsed.transactions)) {
        clientSnapshot = {
          customers: parsed.customers,
          transactions: parsed.transactions,
        };
        return clientSnapshot;
      }
    }
  } catch {
    // Fallback to initial mock data if storage is unavailable
  }
  clientSnapshot = SERVER_SNAPSHOT;
  return clientSnapshot;
}

function updateClientSnapshot(next: LedgerSnapshot) {
  clientSnapshot = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function recalculateCustomer(
  customer: CustomerRecord,
  allTransactions: TransactionRecord[]
): CustomerRecord {
  const customerTxs = allTransactions.filter((tx) => tx.customerId === customer.id);
  const balanceCents = customerTxs.reduce((acc, tx) => {
    const cents = Math.round(Number.parseFloat(tx.amount) * 100);
    return tx.type === "GAVE" ? acc + cents : acc - cents;
  }, 0);

  const sortedDates = customerTxs
    .map((tx) => tx.date)
    .sort((a, b) => b.localeCompare(a));

  return {
    ...customer,
    netBalance: (balanceCents / 100).toFixed(2),
    lastTransactionAt: sortedDates[0] ?? null,
  };
}

const MockLedgerContext = createContext<MockLedgerContextValue | null>(null);

export function MockLedgerProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribe,
    loadClientSnapshot,
    () => SERVER_SNAPSHOT
  );

  const { customers, transactions } = snapshot;

  const summary = useMemo<DashboardSummary>(() => {
    let getCents = 0;
    let giveCents = 0;

    for (const c of customers) {
      const cents = Math.round(Number.parseFloat(c.netBalance) * 100);
      if (cents > 0) {
        getCents += cents;
      } else if (cents < 0) {
        giveCents += Math.abs(cents);
      }
    }

    return {
      totalYouWillGet: getCents / 100,
      totalYouWillGive: giveCents / 100,
      netBalance: (getCents - giveCents) / 100,
      totalContacts: customers.length,
    };
  }, [customers]);

  const addCustomer = (input: AddCustomerInput): CustomerRecord => {
    const current = loadClientSnapshot();
    const newCustomer: CustomerRecord = {
      id: `cust-${crypto.randomUUID().slice(0, 8)}`,
      name: input.name.trim(),
      phone: input.phone.trim(),
      type: input.type,
      netBalance: "0.00",
      lastTransactionAt: null,
      createdAt: new Date().toISOString(),
    };
    updateClientSnapshot({
      customers: [newCustomer, ...current.customers],
      transactions: current.transactions,
    });
    return newCustomer;
  };

  const addTransaction = (input: AddTransactionInput): TransactionRecord => {
    const current = loadClientSnapshot();
    const newTx: TransactionRecord = {
      id: `tx-${crypto.randomUUID().slice(0, 8)}`,
      customerId: input.customerId,
      type: input.type,
      amount: input.amount.toFixed(2),
      date: input.date,
      note:
        input.note.trim() ||
        (input.type === "GAVE" ? "Udhaar given" : "Payment received"),
      createdAt: new Date().toISOString(),
    };

    const nextTransactions = [newTx, ...current.transactions];
    const nextCustomers = current.customers.map((c) =>
      c.id === input.customerId ? recalculateCustomer(c, nextTransactions) : c
    );

    updateClientSnapshot({
      customers: nextCustomers,
      transactions: nextTransactions,
    });
    return newTx;
  };

  const deleteTransaction = (transactionId: string) => {
    const current = loadClientSnapshot();
    const target = current.transactions.find((tx) => tx.id === transactionId);
    if (!target) return;

    const nextTransactions = current.transactions.filter(
      (tx) => tx.id !== transactionId
    );
    const nextCustomers = current.customers.map((c) =>
      c.id === target.customerId ? recalculateCustomer(c, nextTransactions) : c
    );

    updateClientSnapshot({
      customers: nextCustomers,
      transactions: nextTransactions,
    });
  };

  const getCustomerById = (id: string) => customers.find((c) => c.id === id);

  const getTransactionsForCustomer = (customerId: string) =>
    transactions
      .filter((tx) => tx.customerId === customerId)
      .sort((a, b) => {
        const dateCmp = b.date.localeCompare(a.date);
        return dateCmp !== 0 ? dateCmp : b.createdAt.localeCompare(a.createdAt);
      });

  const resetDemoData = () => {
    clientSnapshot = SERVER_SNAPSHOT;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    listeners.forEach((listener) => listener());
  };

  return (
    <MockLedgerContext.Provider
      value={{
        customers,
        transactions,
        summary,
        businessName: "KhataFlow Traders",
        addCustomer,
        addTransaction,
        deleteTransaction,
        getCustomerById,
        getTransactionsForCustomer,
        resetDemoData,
      }}
    >
      {children}
    </MockLedgerContext.Provider>
  );
}

export function useMockLedger() {
  const context = useContext(MockLedgerContext);
  if (!context) {
    throw new Error("useMockLedger must be used inside MockLedgerProvider");
  }
  return context;
}
