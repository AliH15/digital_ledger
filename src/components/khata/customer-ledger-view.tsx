"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  MessageCircle,
  Pencil,
  Phone,
  Trash2,
  ReceiptText,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { TransactionModal } from "@/components/khata/transaction-modal";
import {
  buildWhatsAppReminderUrl,
  formatCurrency,
  formatDate,
  getInitials,
  toNumericAmount,
} from "@/lib/format";
import type {
  CustomerRecord,
  TransactionRecord,
  TransactionType,
} from "@/types/khata";

interface CustomerLedgerViewProps {
  customer: CustomerRecord;
  transactions: TransactionRecord[];
  businessName?: string;
  onAddTransaction: (input: {
    type: TransactionType;
    amount: number;
    date: string;
    note: string;
  }) => Promise<void> | void;
  onUpdateTransaction?: (input: {
    id: string;
    type: TransactionType;
    amount: number;
    date: string;
    note: string;
  }) => Promise<void> | void;
  onDeleteTransaction: (transactionId: string) => Promise<void> | void;
  onDeleteCustomer?: () => Promise<void> | void;
  extraHeaderActions?: React.ReactNode;
}

export function CustomerLedgerView({
  customer,
  transactions,
  businessName = "My Khata Business",
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onDeleteCustomer,
  extraHeaderActions,
}: CustomerLedgerViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<TransactionType>("GAVE");
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState(false);

  const balance = toNumericAmount(customer.netBalance);
  const isPositive = balance > 0;
  const isNegative = balance < 0;

  const totals = transactions.reduce(
    (acc, tx) => {
      const amt = toNumericAmount(tx.amount);
      if (tx.type === "GAVE") acc.gave += amt;
      else acc.got += amt;
      return acc;
    },
    { gave: 0, got: 0 }
  );

  const whatsAppHref = buildWhatsAppReminderUrl({
    phone: customer.phone,
    customerName: customer.name,
    netBalance: customer.netBalance,
    businessName,
  });

  const openCreateModal = (type: TransactionType) => {
    setEditingTx(null);
    setModalType(type);
    setModalOpen(true);
  };

  const openEditModal = (tx: TransactionRecord) => {
    setEditingTx(tx);
    setModalType(tx.type);
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      setDeletingId(id);
      await onDeleteTransaction(id);
      toast.success("Transaction entry deleted");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete entry"
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteCustomer = async () => {
    if (!onDeleteCustomer) return;
    const confirmed = window.confirm(
      `Delete ${customer.name} and all ${transactions.length} ledger entries? This cannot be undone.`
    );
    if (!confirmed) return;

    try {
      setDeletingCustomer(true);
      await onDeleteCustomer();
      toast.success(`${customer.name} deleted`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete contact"
      );
      setDeletingCustomer(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Directory</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {extraHeaderActions}
          <a
            href={whatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-sm font-medium text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
          >
            <MessageCircle className="size-4" />
            <span>Send WhatsApp Reminder</span>
          </a>
          {onDeleteCustomer && (
            <Button
              variant="ghost"
              size="sm"
              disabled={deletingCustomer}
              onClick={handleDeleteCustomer}
              className="h-9 rounded-xl text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
              title="Delete contact"
            >
              <Trash2 className="size-4" />
              <span className="hidden sm:inline">Delete Contact</span>
            </Button>
          )}
        </div>
      </div>

      {/* Contact + Net Balance Card */}
      <Card className="border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div
                className={`flex size-14 shrink-0 items-center justify-center rounded-2xl text-lg font-bold ${
                  customer.type === "CUSTOMER"
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800"
                    : "bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800"
                }`}
              >
                {getInitials(customer.name)}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-50">
                    {customer.name}
                  </h1>
                  <Badge
                    variant="outline"
                    className={
                      customer.type === "CUSTOMER"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    }
                  >
                    {customer.type === "CUSTOMER" ? "Customer" : "Supplier"}
                  </Badge>
                </div>
                <p className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                  <Phone className="size-3.5 text-slate-400" />
                  {customer.phone}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/80 px-5 py-3.5 sm:text-right dark:border-slate-800 dark:bg-slate-950/70">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isPositive
                  ? "You Will Get (Jama)"
                  : isNegative
                  ? "You Will Give (Udhaar)"
                  : "Account Settled"}
              </p>
              <p
                className={`mt-0.5 font-heading text-2xl font-bold tracking-tight tabular-nums sm:text-3xl ${
                  isPositive
                    ? "text-[#10B981]"
                    : isNegative
                    ? "text-[#EF4444]"
                    : "text-slate-700 dark:text-slate-200"
                }`}
              >
                {formatCurrency(balance)}
              </p>
            </div>
          </div>

          {/* Summary Strip & Primary Actions */}
          <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
              <span className="text-slate-500 dark:text-slate-400">
                Total Gave:{" "}
                <strong className="font-semibold tabular-nums text-[#EF4444]">
                  {formatCurrency(totals.gave)}
                </strong>
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="text-slate-500 dark:text-slate-400">
                Total Got:{" "}
                <strong className="font-semibold tabular-nums text-[#10B981]">
                  {formatCurrency(totals.got)}
                </strong>
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="text-slate-500 dark:text-slate-400">
                Entries: <strong className="text-slate-800 dark:text-slate-100">{transactions.length}</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
              <Button
                onClick={() => openCreateModal("GAVE")}
                className="h-10 rounded-xl bg-[#EF4444] px-4 text-white shadow-xs hover:bg-rose-600"
              >
                <ArrowUpRight className="size-4" />
                <span>+ Gave (Udhaar)</span>
              </Button>
              <Button
                onClick={() => openCreateModal("GOT")}
                className="h-10 rounded-xl bg-[#10B981] px-4 text-white shadow-xs hover:bg-emerald-600"
              >
                <ArrowDownLeft className="size-4" />
                <span>- Got (Jama)</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transaction History */}
      <Card className="border-slate-200/90 bg-white shadow-xs overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 px-5 py-3.5 flex items-center justify-between dark:border-slate-800">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Transaction History
          </h2>
          <span className="text-xs text-slate-400 dark:text-slate-500">Newest first</span>
        </div>

        {transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <ReceiptText className="size-6" />
            </div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No ledger entries yet
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Record your first Udhaar (+ Gave) or Jama (- Got) entry using the buttons above.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500 dark:bg-slate-950/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-5 py-3 font-medium">Note / Particulars</th>
                    <th className="px-5 py-3 text-right font-medium text-[#EF4444]">
                      You Gave (Udhaar)
                    </th>
                    <th className="px-5 py-3 text-right font-medium text-[#10B981]">
                      You Got (Jama)
                    </th>
                    <th className="px-5 py-3 text-right font-medium w-24">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {transactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/60"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600 dark:text-slate-400">
                        {formatDate(tx.date)}
                      </td>
                      <td className="px-5 py-3.5 text-slate-900 font-medium dark:text-slate-100">
                        {tx.note || (tx.type === "GAVE" ? "Udhaar given" : "Payment received")}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold tabular-nums">
                        {tx.type === "GAVE" ? (
                          <span className="inline-flex items-center rounded-md bg-rose-50 px-2 py-0.5 text-[#EF4444] dark:bg-rose-950/60">
                            {formatCurrency(tx.amount)}
                          </span>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-700">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold tabular-nums">
                        {tx.type === "GOT" ? (
                          <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[#10B981] dark:bg-emerald-950/60">
                            {formatCurrency(tx.amount)}
                          </span>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-700">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {onUpdateTransaction && (
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => openEditModal(tx)}
                              className="text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:hover:text-slate-100 dark:hover:bg-slate-800"
                              title="Edit entry"
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            disabled={deletingId === tx.id}
                            onClick={() => handleDelete(tx.id)}
                            className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-950/60"
                            title="Delete entry"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
              {transactions.map((tx) => {
                const isGave = tx.type === "GAVE";
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {tx.note || (isGave ? "Udhaar given" : "Payment received")}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{formatDate(tx.date)}</span>
                        <span>•</span>
                        <span
                          className={`font-medium ${
                            isGave ? "text-[#EF4444]" : "text-[#10B981]"
                          }`}
                        >
                          {isGave ? "Gave (Udhaar)" : "Got (Jama)"}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <span
                        className={`rounded-lg px-2.5 py-1 text-sm font-bold tabular-nums ${
                          isGave
                            ? "bg-rose-50 text-[#EF4444] dark:bg-rose-950/60"
                            : "bg-emerald-50 text-[#10B981] dark:bg-emerald-950/60"
                        }`}
                      >
                        {formatCurrency(tx.amount)}
                      </span>
                      {onUpdateTransaction && (
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => openEditModal(tx)}
                          className="text-slate-400 hover:text-slate-800 dark:hover:text-slate-100"
                          title="Edit entry"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={deletingId === tx.id}
                        onClick={() => handleDelete(tx.id)}
                        className="text-slate-400 hover:text-rose-600"
                        title="Delete entry"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Card>

      {/* Key resets modal fields cleanly whenever switching between create/edit */}
      <TransactionModal
        key={editingTx ? `edit-${editingTx.id}` : `create-${modalType}-${open}`}
        open={modalOpen}
        onOpenChange={setModalOpen}
        type={modalType}
        customerName={customer.name}
        editingTransaction={editingTx}
        onSubmitTransaction={async (input) => {
          if (input.id && onUpdateTransaction) {
            await onUpdateTransaction({
              id: input.id,
              type: input.type,
              amount: input.amount,
              date: input.date,
              note: input.note,
            });
          } else {
            await onAddTransaction({
              type: input.type,
              amount: input.amount,
              date: input.date,
              note: input.note,
            });
          }
        }}
      />
    </div>
  );
}
