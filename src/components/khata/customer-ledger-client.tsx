"use client";

import { useRouter } from "next/navigation";
import { Navbar } from "@/components/khata/navbar";
import { CustomerLedgerView } from "@/components/khata/customer-ledger-view";
import {
  createTransactionAction,
  deleteCustomerAction,
  deleteTransactionAction,
  updateTransactionAction,
} from "@/lib/actions/ledger";
import type {
  CustomerRecord,
  TransactionRecord,
  TransactionType,
} from "@/types/khata";

interface CustomerLedgerClientProps {
  businessName: string;
  userEmail: string;
  customer: CustomerRecord;
  transactions: TransactionRecord[];
}

export function CustomerLedgerClient({
  businessName,
  userEmail,
  customer,
  transactions,
}: CustomerLedgerClientProps) {
  const router = useRouter();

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

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar businessName={businessName} userEmail={userEmail} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <CustomerLedgerView
          customer={customer}
          transactions={transactions}
          businessName={businessName}
          onAddTransaction={handleAddTransaction}
          onUpdateTransaction={handleUpdateTransaction}
          onDeleteTransaction={handleDeleteTransaction}
          onDeleteCustomer={handleDeleteCustomer}
        />
      </main>
    </div>
  );
}
