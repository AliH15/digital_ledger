"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu } from "@base-ui/react/menu";
import {
  BookOpenCheck,
  Building2,
  Check,
  ChevronsUpDown,
  Loader2,
  LogOut,
  Pencil,
  PlusCircle,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  createBusinessAction,
  switchBusinessAction,
  updateBusinessNameAction,
} from "@/lib/actions/ledger";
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
import type { BusinessRecord } from "@/types/khata";

interface NavbarProps {
  businesses?: BusinessRecord[];
  activeBusiness?: BusinessRecord;
  businessName?: string;
  userEmail?: string;
  rightSlot?: React.ReactNode;
}

export function Navbar({
  businesses = [],
  activeBusiness,
  businessName = "My Khata Business",
  userEmail,
  rightSlot,
}: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [signingOut, setSigningOut] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newBusinessName, setNewBusinessName] = useState("");
  const [creatingBusiness, setCreatingBusiness] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [nameInput, setNameInput] = useState(activeBusiness?.name ?? businessName);
  const [savingName, setSavingName] = useState(false);

  const displayBusinessName = activeBusiness?.name ?? businessName;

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

  const handleSwitchBusiness = async (biz: BusinessRecord) => {
    if (biz.id === activeBusiness?.id) return;
    try {
      setSwitchingId(biz.id);
      const res = await switchBusinessAction(biz.id);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(`Switched to ${res.data.name}`);
      if (pathname !== "/") {
        router.push("/");
      }
      router.refresh();
    } catch {
      toast.error("Failed to switch business");
    } finally {
      setSwitchingId(null);
    }
  };

  const handleCreateBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreatingBusiness(true);
      const res = await createBusinessAction(newBusinessName);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(`Created and switched to ${res.data.name}`);
      setNewBusinessName("");
      setCreateOpen(false);
      if (pathname !== "/") {
        router.push("/");
      }
      router.refresh();
    } catch {
      toast.error("Failed to create business");
    } finally {
      setCreatingBusiness(false);
    }
  };

  const handleSaveBusinessName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;
    try {
      setSavingName(true);
      const res = await updateBusinessNameAction({
        businessId: activeBusiness.id,
        name: nameInput,
      });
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
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2.5 px-4 sm:px-6">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link href="/" className="flex items-center gap-2 group shrink-0">
              <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 transition-transform group-hover:scale-105">
                <BookOpenCheck className="size-5" />
              </div>
              <span className="hidden sm:inline text-lg font-bold tracking-tight text-slate-900">
                KhataFlow
              </span>
            </Link>

            {userEmail && activeBusiness ? (
              <Menu.Root>
                <Menu.Trigger
                  render={
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={Boolean(switchingId)}
                      className="h-9 max-w-[190px] sm:max-w-[260px] justify-between gap-2 rounded-xl border-slate-200 bg-slate-50/80 px-2.5 text-slate-800 hover:bg-slate-100"
                    />
                  }
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    {switchingId ? (
                      <Loader2 className="size-3.5 shrink-0 animate-spin text-emerald-600" />
                    ) : (
                      <Building2 className="size-3.5 shrink-0 text-emerald-600" />
                    )}
                    <span className="truncate font-medium text-xs sm:text-sm">
                      {displayBusinessName}
                    </span>
                  </span>
                  <ChevronsUpDown className="size-3.5 shrink-0 text-slate-400" />
                </Menu.Trigger>

                <Menu.Portal>
                  <Menu.Positioner sideOffset={6} align="start" className="z-50">
                    <Menu.Popup className="min-w-60 max-w-72 rounded-xl border border-slate-200 bg-white p-1.5 text-sm text-slate-800 shadow-lg ring-1 ring-slate-900/5 outline-none">
                      <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Your Businesses ({businesses.length})
                      </div>

                      <div className="max-h-56 overflow-y-auto space-y-0.5">
                        {businesses.map((biz) => {
                          const isActive = biz.id === activeBusiness.id;
                          return (
                            <Menu.Item
                              key={biz.id}
                              onClick={() => handleSwitchBusiness(biz)}
                              className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors outline-none select-none data-highlighted:bg-slate-100 ${
                                isActive
                                  ? "bg-emerald-50/80 font-semibold text-emerald-800"
                                  : "text-slate-700"
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <Building2
                                  className={`size-4 shrink-0 ${
                                    isActive ? "text-emerald-600" : "text-slate-400"
                                  }`}
                                />
                                <span className="truncate">{biz.name}</span>
                              </span>
                              {isActive && (
                                <Check className="size-4 shrink-0 text-emerald-600" />
                              )}
                            </Menu.Item>
                          );
                        })}
                      </div>

                      <Menu.Separator className="my-1.5 h-px bg-slate-100" />

                      <Menu.Item
                        onClick={() => {
                          setNameInput(activeBusiness.name);
                          setEditOpen(true);
                        }}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-slate-700 outline-none select-none data-highlighted:bg-slate-100"
                      >
                        <Pencil className="size-4 text-slate-400" />
                        <span>Rename Current Business</span>
                      </Menu.Item>

                      <Menu.Item
                        onClick={() => {
                          setNewBusinessName("");
                          setCreateOpen(true);
                        }}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-emerald-700 outline-none select-none data-highlighted:bg-emerald-50"
                      >
                        <PlusCircle className="size-4 text-emerald-600" />
                        <span>Create New Business</span>
                      </Menu.Item>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.Root>
            ) : (
              <span className="truncate text-xs text-slate-500">
                {displayBusinessName}
              </span>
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

      {/* Create New Business Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-sm rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle>Create New Business</DialogTitle>
            <DialogDescription>
              Add another shop or business ledger under your account. Each business keeps its own contacts and balances.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateBusiness} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="new-business-name">Business / Shop Name</Label>
              <Input
                id="new-business-name"
                placeholder="e.g. Al-Noor Electronics Branch 2"
                value={newBusinessName}
                onChange={(e) => setNewBusinessName(e.target.value)}
                required
                minLength={2}
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
                disabled={creatingBusiness}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={creatingBusiness}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {creatingBusiness ? "Creating..." : "Create Business"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Rename Active Business Modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-sm rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle>Rename Business</DialogTitle>
            <DialogDescription>
              Displayed on your navbar switcher, WhatsApp reminders, and PDF statements.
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
                autoFocus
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
