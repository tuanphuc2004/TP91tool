import { NextResponse } from "next/server";
import { isAppwriteConfigured } from "@/lib/appwrite/env";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "TP91tool",
    appwriteConfigured: isAppwriteConfigured(),
  });
}
