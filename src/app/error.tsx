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
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md border-slate-200 bg-white shadow-sm rounded-2xl">
        <CardContent className="flex flex-col items-center p-8 text-center">
          <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertCircle className="size-6" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Something went wrong
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Could not load your ledger data. Please check your database connection or try again.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Button onClick={reset} className="rounded-xl bg-slate-900 text-white">
              <RotateCcw className="size-4" />
              Try Again
            </Button>
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Sign In
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
