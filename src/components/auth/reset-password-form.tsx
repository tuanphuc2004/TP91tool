"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { resetPasswordAction } from "@/app/actions/auth";

export function ResetPasswordForm({ userId, secret }: { userId?: string; secret?: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Mật khẩu mới cần tối thiểu 8 ký tự.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    try {
      const result = await resetPasswordAction({ userId, secret, password });
      if (result.error) {
        setError(result.error);
        return;
      }
      setSuccess(true);
      router.push("/login");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md rounded-2xl border-border shadow-xs">
      <CardHeader>
        <div className="mb-1 inline-flex size-10 items-center justify-center rounded-xl bg-accent text-primary">
          <KeyRound className="size-5" />
        </div>
        <CardTitle className="text-xl font-bold">Đặt lại mật khẩu</CardTitle>
        <CardDescription>
          Nhập mật khẩu mới cho tài khoản TP91tool của bạn.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!userId || !secret ? (
          <div className="space-y-4">
            <Alert variant="destructive">
              <AlertTitle>Liên kết không hợp lệ hoặc đã hết hạn</AlertTitle>
              <AlertDescription className="mt-1 text-xs">
                Vui lòng yêu cầu lại liên kết đặt lại mật khẩu từ trang đăng nhập.
              </AlertDescription>
            </Alert>
            <Button asChild className="w-full">
              <Link href="/login">Quay lại trang đăng nhập</Link>
            </Button>
          </div>
        ) : success ? (
          <Alert>
            <CheckCircle2 className="size-4 text-primary" />
            <AlertTitle>Đổi mật khẩu thành công</AlertTitle>
            <AlertDescription>
              Đang chuyển hướng bạn vào hệ thống...
            </AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="reset-password">Mật khẩu mới</Label>
              <PasswordInput
                id="reset-password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 8 ký tự"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reset-confirm-password">Nhập lại mật khẩu mới</Label>
              <PasswordInput
                id="reset-confirm-password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
              />
            </div>

            <Button type="submit" className="w-full active:scale-[0.97]" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Đang cập nhật
                </>
              ) : (
                "Cập nhật mật khẩu mới"
              )}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
