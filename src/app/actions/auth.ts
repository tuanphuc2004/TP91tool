"use server";

import { cookies, headers } from "next/headers";
import { Account, AppwriteException, ID } from "node-appwrite";
import { z } from "zod";
import { createAdminClient, createAppwriteClient, getSessionAccount, SESSION_COOKIE } from "@/lib/appwrite/server";
import { isAppwriteConfigured } from "@/lib/appwrite/env";
import { checkRateLimit } from "@/lib/rate-limit";

const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().max(256),
  mode: z.enum(["login", "register", "forgot"]),
});

function authRedirect(path: string) {
  const url = process.env.APP_URL ?? "http://localhost:3000";
  return new URL(path, url).toString();
}

export async function submitAuthAction(input: unknown) {
  if (!isAppwriteConfigured()) return { error: "Hệ thống chưa cấu hình Appwrite." };
  const parsed = credentials.safeParse(input);
  if (!parsed.success) return { error: "Email hoặc mật khẩu không hợp lệ." };

  const { email, password, mode } = parsed.data;
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (
    !checkRateLimit(`auth:ip:${mode}:${ip}`, 20, 60_000).allowed ||
    !checkRateLimit(`auth:email:${mode}:${email}`, 5, 60_000).allowed
  ) {
    return { error: "Vui lòng chờ một phút rồi thử lại." };
  }

  try {
    if (mode === "forgot") {
      try {
        await new Account(createAppwriteClient()).createRecovery({
          email,
          url: authRedirect("/reset-password"),
        });
      } catch (error) {
        if (!(error instanceof AppwriteException) || error.type !== "user_not_found") throw error;
      }
      return { sent: true };
    }

    const account = new Account(createAdminClient());
    if (mode === "register") {
      if (password.length < 8) return { error: "Mật khẩu cần tối thiểu 8 ký tự." };
      await account.create({ userId: ID.unique(), email, password });
    }

    const session = await account.createEmailPasswordSession({ email, password });
    (await cookies()).set(SESSION_COOKIE, session.secret, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: new Date(session.expire),
    });
    if (mode === "register") {
      const sessionAccount = new Account(createAppwriteClient().setSession(session.secret));
      try {
        await sessionAccount.createEmailVerification({ url: authRedirect("/verify-email") });
      } catch (error) {
        console.error("Unable to send email verification", error);
      }
    }
    return { authenticated: true };
  } catch (error) {
    if (mode === "login" && error instanceof AppwriteException && error.code === 401) {
      return { error: "Email hoặc mật khẩu không đúng." };
    }
    if (mode === "register" && error instanceof AppwriteException && error.code === 409) {
      return { error: "Email đã được đăng ký. Bạn có thể đăng nhập hoặc đặt lại mật khẩu." };
    }
    console.error("Appwrite authentication failed", { mode, code: error instanceof AppwriteException ? error.code : undefined });
    return { error: "Không thể hoàn tất thao tác lúc này. Vui lòng thử lại." };
  }
}

const recovery = z.object({
  userId: z.string().min(1).max(36),
  secret: z.string().min(1).max(512),
  password: z.string().min(8).max(256),
});

export async function resetPasswordAction(input: unknown) {
  const parsed = recovery.safeParse(input);
  if (!isAppwriteConfigured() || !parsed.success) {
    return { error: "Liên kết hoặc mật khẩu mới không hợp lệ." };
  }
  try {
    await new Account(createAppwriteClient()).updateRecovery(parsed.data);
    return { ok: true };
  } catch {
    return { error: "Không thể đặt lại mật khẩu. Hãy yêu cầu liên kết mới và thử lại." };
  }
}

export async function signOutAction() {
  const account = await getSessionAccount();
  try {
    await account?.deleteSession({ sessionId: "current" });
  } catch (error) {
    if (!(error instanceof AppwriteException) || error.code !== 401) throw error;
  } finally {
    (await cookies()).delete(SESSION_COOKIE);
  }
}
