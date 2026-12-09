import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { Skeleton } from "@/components/ui/skeleton";

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const { isConfigured } = getSupabaseEnv();
  const params = await searchParams;

  return (
    <AuthForm
      supabaseConfigured={isConfigured}
      initialError={params.error}
    />
  );
}

export default function LoginPage(props: LoginPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
          <Skeleton className="h-[460px] w-full max-w-md rounded-2xl" />
        </div>
      }
    >
      <LoginContent {...props} />
    </Suspense>
  );
}
