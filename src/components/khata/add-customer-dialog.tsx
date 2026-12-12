"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CustomerType } from "@/types/khata";

interface AddCustomerDialogProps {
  onAddCustomer: (input: {
    name: string;
    phone: string;
    type: CustomerType;
  }) => Promise<void> | void;
  triggerClassName?: string;
}

export function AddCustomerDialog({
  onAddCustomer,
  triggerClassName,
}: AddCustomerDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState<CustomerType>("CUSTOMER");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      toast.error("Please enter a valid contact name (at least 2 characters)");
      return;
    }
    if (trimmedPhone.replace(/[^\d]/g, "").length < 7) {
      toast.error("Please enter a valid phone number");
      return;
    }

    try {
      setSubmitting(true);
      await onAddCustomer({
        name: trimmedName,
        phone: trimmedPhone,
        type,
      });
      toast.success(`${trimmedName} added as ${type === "CUSTOMER" ? "Customer" : "Supplier"}`);
      setName("");
      setPhone("");
      setType("CUSTOMER");
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to add contact"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            className={`h-10 rounded-xl bg-slate-900 px-4 text-white shadow-xs hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 ${triggerClassName ?? ""}`}
          />
        }
      >
        <UserPlus className="size-4" />
        <span>Add Customer</span>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-slate-900 dark:text-slate-50">
            Add Customer / Supplier
          </DialogTitle>
          <DialogDescription>
            Create a new khata contact to start tracking Udhaar and Jama entries.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="contact-name">Full Name / Business Name</Label>
            <Input
              id="contact-name"
              placeholder="e.g. Tariq Electronics"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-phone">Phone Number (for WhatsApp)</Label>
            <Input
              id="contact-phone"
              type="tel"
              placeholder="e.g. +92 300 1234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-type">Account Type</Label>
            <Select
              value={type}
              onValueChange={(val) => {
                if (val === "CUSTOMER" || val === "SUPPLIER") {
                  setType(val);
                }
              }}
            >
              <SelectTrigger id="contact-type" className="w-full h-9">
                <SelectValue>
                  {type === "CUSTOMER" ? "Customer" : "Supplier"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CUSTOMER">Customer (Receives Udhaar / Pays Jama)</SelectItem>
                <SelectItem value="SUPPLIER">Supplier (Sends Stock / Receives Payment)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {submitting ? "Saving..." : "Save Contact"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
