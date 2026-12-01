import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isAppwriteConfigured } from "@/lib/appwrite/env";

export const metadata: Metadata = {
  title: "Đặt lại mật khẩu",
  description: "Tạo mật khẩu mới cho tài khoản TP91tool của bạn.",
};

async function ResetPasswordContent({ searchParams }: ResetPasswordProps) {
  if (!isAppwriteConfigured()) {
    return (
      <div className="w-full max-w-xl space-y-4">
        <Alert>
          <AlertTitle>Chưa cấu hình Appwrite</AlertTitle>
          <AlertDescription className="mt-1 text-xs">
            Vui lòng gắn biến môi trường Appwrite trong <code>.env.local</code> hoặc Vercel.
          </AlertDescription>
        </Alert>
        <Button asChild variant="outline">
          <Link href="/">Quay về trang chủ</Link>
        </Button>
      </div>
    );
  }

  const { userId, secret } = await searchParams;
  return <ResetPasswordForm userId={userId} secret={secret} />;
}

type ResetPasswordProps = { searchParams: Promise<{ userId?: string; secret?: string }> };

export default function ResetPasswordPage({ searchParams }: ResetPasswordProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-14 sm:px-6">
        <Suspense fallback={<Skeleton className="h-[360px] w-full max-w-md rounded-2xl" />}>
          <ResetPasswordContent searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
