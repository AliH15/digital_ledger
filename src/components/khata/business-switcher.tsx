"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  Check,
  ChevronsUpDown,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  createBusinessAction,
  deleteBusinessAction,
  renameBusinessAction,
  switchBusinessAction,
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

interface BusinessSwitcherProps {
  businesses: BusinessRecord[];
  activeBusiness: BusinessRecord;
}

export function BusinessSwitcher({
  businesses,
  activeBusiness,
}: BusinessSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newBusinessName, setNewBusinessName] = useState("");
  const [creating, setCreating] = useState(false);

  const [renameTarget, setRenameTarget] = useState<BusinessRecord | null>(null);
  const [renameInput, setRenameInput] = useState("");
  const [renaming, setRenaming] = useState(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const handleSwitch = async (business: BusinessRecord) => {
    if (business.id === activeBusiness.id) {
      setMenuOpen(false);
      return;
    }

    try {
      setSwitchingId(business.id);
      const res = await switchBusinessAction(business.id);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(`Switched to ${business.name}`);
      setMenuOpen(false);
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
    const trimmed = newBusinessName.trim();
    if (trimmed.length < 2) {
      toast.error("Business name must be at least 2 characters");
      return;
    }

    try {
      setCreating(true);
      const res = await createBusinessAction(trimmed);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(`Created & switched to ${res.data.name}`);
      setNewBusinessName("");
      setCreateOpen(false);
      setMenuOpen(false);
      if (pathname !== "/") {
        router.push("/");
      }
      router.refresh();
    } catch {
      toast.error("Failed to create business");
    } finally {
      setCreating(false);
    }
  };

  const handleRenameBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;

    const trimmed = renameInput.trim();
    if (trimmed.length < 2) {
      toast.error("Business name must be at least 2 characters");
      return;
    }

    try {
      setRenaming(true);
      const res = await renameBusinessAction({
        businessId: renameTarget.id,
        name: trimmed,
      });
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(`Renamed to ${res.data.name}`);
      setRenameTarget(null);
      router.refresh();
    } catch {
      toast.error("Failed to rename business");
    } finally {
      setRenaming(false);
    }
  };

  const handleDeleteBusiness = async (business: BusinessRecord) => {
    if (businesses.length <= 1) {
      toast.error("You must keep at least one business account");
      return;
    }
    const confirmed = window.confirm(
      `Delete "${business.name}" and all its contacts and transactions? This cannot be undone.`
    );
    if (!confirmed) return;

    try {
      setDeletingId(business.id);
      const res = await deleteBusinessAction(business.id);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(`Deleted ${business.name}`);
      setMenuOpen(false);
      if (pathname !== "/") {
        router.push("/");
      }
      router.refresh();
    } catch {
      toast.error("Failed to delete business");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <div ref={containerRef} className="relative">
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={menuOpen}
          aria-haspopup="listbox"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="h-9 max-w-[180px] sm:max-w-[240px] justify-between gap-2 rounded-xl border-slate-200 bg-slate-50/80 px-2.5 text-slate-800 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          <span className="flex items-center gap-1.5 min-w-0">
            <Building2 className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="truncate text-xs sm:text-sm font-medium">
              {activeBusiness.name}
            </span>
          </span>
          <ChevronsUpDown className="size-3.5 shrink-0 text-slate-400" />
        </Button>

        {menuOpen && (
          <div
            role="listbox"
            aria-label="Switch business"
            className="absolute left-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg ring-1 ring-slate-900/5 z-50 dark:border-slate-800 dark:bg-slate-900 dark:ring-white/10"
          >
            <div className="px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Businesses ({businesses.length})
              </span>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-0.5">
              {businesses.map((business) => {
                const isActive = business.id === activeBusiness.id;
                const isSwitching = switchingId === business.id;
                const isDeleting = deletingId === business.id;

                return (
                  <div
                    key={business.id}
                    className={`flex items-center justify-between gap-1 rounded-xl px-2 py-1.5 text-sm transition-colors ${
                      isActive
                        ? "bg-emerald-50/90 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-100"
                        : "text-slate-700 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:bg-slate-800/80"
                    }`}
                  >
                    <button
                      type="button"
                      disabled={Boolean(switchingId || deletingId)}
                      onClick={() => handleSwitch(business)}
                      className="flex flex-1 min-w-0 items-center gap-2 text-left py-0.5"
                    >
                      <span className="flex size-5 shrink-0 items-center justify-center">
                        {isSwitching ? (
                          <Loader2 className="size-3.5 animate-spin text-emerald-600" />
                        ) : isActive ? (
                          <Check className="size-4 text-[#10B981]" />
                        ) : (
                          <Building2 className="size-3.5 text-slate-400" />
                        )}
                      </span>
                      <span className="truncate font-medium">
                        {business.name}
                      </span>
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => {
                          setRenameTarget(business);
                          setRenameInput(business.name);
                          setMenuOpen(false);
                        }}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title={`Rename ${business.name}`}
                      >
                        <Pencil className="size-3" />
                      </Button>
                      {businesses.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          disabled={isDeleting}
                          onClick={() => handleDeleteBusiness(business)}
                          className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60"
                          title={`Delete ${business.name}`}
                        >
                          {isDeleting ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            <Trash2 className="size-3" />
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-1.5 border-t border-slate-100 pt-1.5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setCreateOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50 transition-colors dark:text-emerald-400 dark:hover:bg-emerald-950/50"
              >
                <Plus className="size-4" />
                <span>Create New Business</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Business Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-sm rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle>Create New Business</DialogTitle>
            <DialogDescription>
              Add another shop or business ledger under your account. Each business maintains its own contacts and balances.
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
                disabled={creating}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={creating}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {creating ? "Creating..." : "Create & Switch"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Rename Business Dialog */}
      <Dialog
        open={Boolean(renameTarget)}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle>Rename Business</DialogTitle>
            <DialogDescription>
              Displayed in your navbar switcher, WhatsApp reminders, and PDF statements.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRenameBusiness} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="rename-business-input">Business / Shop Name</Label>
              <Input
                id="rename-business-input"
                value={renameInput}
                onChange={(e) => setRenameInput(e.target.value)}
                required
                minLength={2}
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRenameTarget(null)}
                disabled={renaming}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={renaming}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {renaming ? "Saving..." : "Save Name"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
