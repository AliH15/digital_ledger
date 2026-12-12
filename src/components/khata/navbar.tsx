"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpenCheck, LogOut, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BusinessSwitcher } from "@/components/khata/business-switcher";
import { ThemeToggle } from "@/components/khata/theme-toggle";
import type { BusinessRecord } from "@/types/khata";

interface NavbarProps {
  businesses: BusinessRecord[];
  activeBusiness: BusinessRecord;
  userEmail?: string;
  rightSlot?: React.ReactNode;
}

export function Navbar({
  businesses,
  activeBusiness,
  userEmail,
  rightSlot,
}: NavbarProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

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

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 sm:gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 transition-transform group-hover:scale-105">
              <BookOpenCheck className="size-5" />
            </div>
            <div className="hidden xs:flex sm:flex items-center gap-2">
              <span className="font-heading text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
                KhataFlow
              </span>
              <Badge
                variant="secondary"
                className="hidden md:inline-flex bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px] font-medium dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
              >
                Digital Khata
              </Badge>
            </div>
          </Link>

          <span className="hidden sm:inline-block text-slate-300 dark:text-slate-700 select-none">
            /
          </span>

          <BusinessSwitcher
            businesses={businesses}
            activeBusiness={activeBusiness}
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {rightSlot}
          {userEmail && (
            <>
              <span className="hidden lg:inline-block max-w-[180px] truncate text-xs text-slate-500 dark:text-slate-400">
                {userEmail}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={signingOut}
                onClick={handleSignOut}
                className="h-9 rounded-xl border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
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
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
