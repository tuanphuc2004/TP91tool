import { NextResponse } from "next/server";
import { Account } from "node-appwrite";
import { createAppwriteClient } from "@/lib/appwrite/server";
import { isAppwriteConfigured } from "@/lib/appwrite/env";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const userId = url.searchParams.get("userId");
  const secret = url.searchParams.get("secret");
  if (userId && secret && isAppwriteConfigured()) {
    try {
      await new Account(createAppwriteClient()).updateEmailVerification({ userId, secret });
      return NextResponse.redirect(new URL("/", url));
    } catch {
      return NextResponse.redirect(new URL("/login?error=link_invalid", url));
    }
  }
  return NextResponse.redirect(new URL("/login?error=link_invalid", url));
}
