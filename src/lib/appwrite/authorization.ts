import { cache } from "react";
import { Query } from "node-appwrite";
import type { Models } from "node-appwrite";
import { hasAdminPermission, isAuthorizedSuperAdmin, normalizeEmail } from "../auth";
import { DATABASE_ID, isAppwriteConfigured } from "./env";
import { getCurrentUser, getTables, toRecord } from "./server";
import type { AdminAccountRecord, AdminActor, AdminPermission } from "../types";

export type AdminRow = Models.Row & Omit<AdminAccountRecord, "id">;
const ADMIN_PERMISSIONS: AdminPermission[] = ["catalog", "orders", "requests"];

export const getCurrentAdminActor = cache(async (): Promise<AdminActor | null> => {
  if (!isAppwriteConfigured()) return null;
  const user = await getCurrentUser();
  if (!user) return null;

  try {
    const { rows } = await getTables().listRows<AdminRow>({
      databaseId: DATABASE_ID,
      tableId: "admin_accounts",
      queries: [Query.equal("email", normalizeEmail(user.email)), Query.limit(1)],
    });
    if (!rows[0]) return null;
    const record = toRecord<AdminAccountRecord>(rows[0]);
    const isSuperAdmin = record.role === "super_admin";
    const matchesAccount = isSuperAdmin
      ? isAuthorizedSuperAdmin(record.user_id, user)
      : record.user_id
        ? record.user_id === user.$id
        : user.emailVerification;
    const permissions = record.permissions.filter((value) => ADMIN_PERMISSIONS.includes(value));
    if (!record.is_active || !matchesAccount || (!isSuperAdmin && !permissions.length)) return null;
    return {
      userId: user.$id,
      email: normalizeEmail(user.email),
      isSuperAdmin,
      permissions: isSuperAdmin ? ADMIN_PERMISSIONS : permissions,
      canManageAdmins: isSuperAdmin,
    };
  } catch (error) {
    console.error("Unable to load administrator permissions", error);
    return null;
  }
});

export async function canReadAdminSection(permission: AdminPermission) {
  return hasAdminPermission(await getCurrentAdminActor(), permission);
}
