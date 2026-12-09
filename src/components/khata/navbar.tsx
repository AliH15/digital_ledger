"use client";

import Link from "next/link";
import { BookOpenCheck, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface NavbarProps {
  businessName?: string;
  onResetDemo?: () => void;
  rightSlot?: React.ReactNode;
}

export function Navbar({
  businessName = "KhataFlow Traders",
  onResetDemo,
  rightSlot,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 transition-transform group-hover:scale-105">
            <BookOpenCheck className="size-5" />
          </div>
          <div className="flex flex-col">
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
            <span className="text-xs text-slate-500 leading-none">
              {businessName}
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          {rightSlot}
          {onResetDemo && (
            <Button
              variant="ghost"
              size="sm"
              className="text-slate-600 hover:text-slate-900"
              onClick={() => {
                onResetDemo();
                toast.success("Demo ledger data restored");
              }}
            >
              <RotateCcw className="size-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
