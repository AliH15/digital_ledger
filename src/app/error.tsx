"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("KhataFlow route error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <Card className="w-full max-w-md border-slate-200 bg-white shadow-sm rounded-2xl dark:border-slate-800 dark:bg-slate-900">
        <CardContent className="flex flex-col items-center p-8 text-center">
          <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
            <AlertCircle className="size-6" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
            Something went wrong
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Could not load your ledger data. Please check your database connection or try again.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Button onClick={reset} className="rounded-xl bg-slate-900 text-white dark:bg-emerald-600 dark:hover:bg-emerald-700">
              <RotateCcw className="size-4" />
              Try Again
            </Button>
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Sign In
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
