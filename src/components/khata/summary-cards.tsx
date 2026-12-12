"use client";

import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import type { DashboardSummary } from "@/types/khata";

interface SummaryCardsProps {
  summary: DashboardSummary;
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  const netPositive = summary.netBalance >= 0;

  return (
    <section
      aria-label="Ledger summary"
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 sm:gap-4"
    >
      {/* Total You Will Get (Emerald Green #10B981) */}
      <Card className="border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-white to-white shadow-xs dark:border-emerald-900/70 dark:from-emerald-950/50 dark:via-slate-900 dark:to-slate-900">
        <CardContent className="flex items-center justify-between p-4 sm:p-5">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Total You Will Get
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight tabular-nums text-[#10B981] sm:text-3xl">
              {formatCurrency(summary.totalYouWillGet)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Receivable (Jama)</p>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#10B981]/15 text-[#10B981]">
            <ArrowDownLeft className="size-5" />
          </div>
        </CardContent>
      </Card>

      {/* Total You Will Give (Rose Red #EF4444) */}
      <Card className="border-rose-200/80 bg-gradient-to-br from-rose-50/90 via-white to-white shadow-xs dark:border-rose-900/70 dark:from-rose-950/50 dark:via-slate-900 dark:to-slate-900">
        <CardContent className="flex items-center justify-between p-4 sm:p-5">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-rose-700 dark:text-rose-400">
              Total You Will Give
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight tabular-nums text-[#EF4444] sm:text-3xl">
              {formatCurrency(summary.totalYouWillGive)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Payable (Udhaar)</p>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#EF4444]/15 text-[#EF4444]">
            <ArrowUpRight className="size-5" />
          </div>
        </CardContent>
      </Card>

      {/* Net Balance */}
      <Card className="border-slate-200 bg-gradient-to-br from-slate-50 via-white to-white shadow-xs dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
        <CardContent className="flex items-center justify-between p-4 sm:p-5">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Net Balance
            </p>
            <p
              className={`font-heading text-2xl font-bold tracking-tight tabular-nums sm:text-3xl ${
                summary.netBalance === 0
                  ? "text-slate-700 dark:text-slate-200"
                  : netPositive
                  ? "text-[#10B981]"
                  : "text-[#EF4444]"
              }`}
            >
              {summary.netBalance < 0 ? "-" : ""}
              {formatCurrency(summary.netBalance)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {summary.netBalance === 0
                ? "All accounts settled"
                : netPositive
                ? "Net receivable across contacts"
                : "Net payable across contacts"}
            </p>
          </div>
          <div
            className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${
              summary.netBalance === 0
                ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                : netPositive
                ? "bg-[#10B981]/15 text-[#10B981]"
                : "bg-[#EF4444]/15 text-[#EF4444]"
            }`}
          >
            <Wallet className="size-5" />
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
