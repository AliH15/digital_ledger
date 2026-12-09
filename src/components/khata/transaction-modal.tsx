"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatInputDate } from "@/lib/format";
import type { TransactionType } from "@/types/khata";

interface TransactionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: TransactionType;
  customerName: string;
  onSubmitTransaction: (input: {
    type: TransactionType;
    amount: number;
    date: string;
    note: string;
  }) => Promise<void> | void;
}

export function TransactionModal({
  open,
  onOpenChange,
  type,
  customerName,
  onSubmitTransaction,
}: TransactionModalProps) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => formatInputDate());
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isGave = type === "GAVE";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number.parseFloat(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error("Please enter a valid positive amount");
      return;
    }

    if (!date) {
      toast.error("Please select a transaction date");
      return;
    }

    try {
      setSubmitting(true);
      await onSubmitTransaction({
        type,
        amount: Math.round(numericAmount * 100) / 100,
        date,
        note: note.trim(),
      });
      toast.success(
        isGave
          ? `Recorded Rs. ${numericAmount.toLocaleString()} Udhaar given`
          : `Recorded Rs. ${numericAmount.toLocaleString()} Jama received`
      );
      setAmount("");
      setNote("");
      setDate(formatInputDate());
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save entry"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle
            className={`text-lg font-semibold ${
              isGave ? "text-[#EF4444]" : "text-[#10B981]"
            }`}
          >
            {isGave ? "+ You Gave (Udhaar)" : "- You Got (Jama)"}
          </DialogTitle>
          <DialogDescription>
            {isGave
              ? `Record credit or payment given to ${customerName}.`
              : `Record payment or goods received from ${customerName}.`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="tx-amount">Amount (Rs.)</Label>
            <Input
              id="tx-amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="h-11 text-lg font-semibold tabular-nums"
              required
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-date">Transaction Date</Label>
            <Input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-note">Note / Item Details</Label>
            <Input
              id="tx-note"
              placeholder={
                isGave
                  ? "e.g. Invoice #104 stock delivered"
                  : "e.g. Cash received / JazzCash"
              }
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className={`text-white ${
                isGave
                  ? "bg-[#EF4444] hover:bg-rose-600"
                  : "bg-[#10B981] hover:bg-emerald-600"
              }`}
            >
              {submitting
                ? "Saving..."
                : isGave
                ? "Save Gave Entry"
                : "Save Got Entry"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
