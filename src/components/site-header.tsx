import { Suspense } from "react";
import { getCurrentAdminActor } from "@/lib/data/catalog";
import { getCurrentUser } from "@/lib/appwrite/server";
import { SiteHeaderClient, type HeaderUserState } from "./site-header-client";

async function HeaderWithAuth() {
  const user = await getCurrentUser();
  const initialUser: HeaderUserState | null = user
    ? { email: user.email, isAdmin: Boolean(await getCurrentAdminActor()) }
    : null;
  return <SiteHeaderClient initialUser={initialUser} />;
}

export function SiteHeader() {
  return (
    <Suspense fallback={<SiteHeaderClient initialUser={null} />}>
      <HeaderWithAuth />
    </Suspense>
  );
}
