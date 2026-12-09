"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpenCheck, LogOut, Pencil, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { updateBusinessNameAction } from "@/lib/actions/ledger";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

interface NavbarProps {
  businessName?: string;
  userEmail?: string;
  rightSlot?: React.ReactNode;
}

export function Navbar({
  businessName = "My Khata Business",
  userEmail,
  rightSlot,
}: NavbarProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [nameInput, setNameInput] = useState(businessName);
  const [savingName, setSavingName] = useState(false);

  const handleSignOut = async () => {
    try {
      setSigningOut(true);
      const supabase = createClient();
      await supabase.auth.signOut();
      toast.success("Signed out");
      router.push("/login");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sign out failed");
    } finally {
      setSigningOut(false);
    }
  };

  const handleSaveBusinessName = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingName(true);
      const res = await updateBusinessNameAction(nameInput);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success("Business name updated");
      setEditOpen(false);
      router.refresh();
    } catch {
      toast.error("Failed to update business name");
    } finally {
      setSavingName(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link href="/" className="flex items-center gap-2.5 group min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 transition-transform group-hover:scale-105">
                <BookOpenCheck className="size-5" />
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold tracking-tight text-slate-900">
                    KhataFlow
                  </span>
                  <Badge
                    variant="secondary"
                    className="hidden sm:inline-flex bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px] font-medium"
                  >
                    Digital Khata
                  </Badge>
                </div>
                <span className="truncate text-xs text-slate-500 leading-none">
                  {businessName}
                </span>
              </div>
            </Link>

            {userEmail && (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => {
                  setNameInput(businessName);
                  setEditOpen(true);
                }}
                className="text-slate-400 hover:text-slate-700"
                title="Edit business name"
              >
                <Pencil className="size-3" />
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {rightSlot}
            {userEmail && (
              <>
                <span className="hidden md:inline-block max-w-[180px] truncate text-xs text-slate-500">
                  {userEmail}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={signingOut}
                  onClick={handleSignOut}
                  className="rounded-xl border-slate-200 text-slate-700 hover:bg-slate-100"
                >
                  {signingOut ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <LogOut className="size-3.5" />
                  )}
                  <span className="hidden sm:inline">Sign Out</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-sm rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle>Update Business Name</DialogTitle>
            <DialogDescription>
              Displayed on your ledger header, WhatsApp reminders, and PDF statements.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveBusinessName} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="business-name-input">Business / Shop Name</Label>
              <Input
                id="business-name-input"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                required
                minLength={2}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditOpen(false)}
                disabled={savingName}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingName}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {savingName ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
