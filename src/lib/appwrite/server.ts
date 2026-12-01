import { cache } from "react";
import { cookies } from "next/headers";
import { Account, AppwriteException, Client, Query, TablesDB } from "node-appwrite";
import type { Models } from "node-appwrite";
import { DATABASE_ID, getAppwriteEnv, isAppwriteConfigured } from "./env";

export const SESSION_COOKIE = "tp91_session";

export function createAppwriteClient() {
  const { endpoint, project } = getAppwriteEnv();
  return new Client().setEndpoint(endpoint).setProject(project);
}

export function createAdminClient() {
  return createAppwriteClient().setKey(getAppwriteEnv().key);
}

export async function getSessionAccount() {
  if (!isAppwriteConfigured()) return null;
  const secret = (await cookies()).get(SESSION_COOKIE)?.value;
  return secret ? new Account(createAppwriteClient().setSession(secret)) : null;
}

export const getCurrentUser = cache(async () => {
  const account = await getSessionAccount();
  if (!account) return null;
  try {
    return await account.get();
  } catch (error) {
    if (!(error instanceof AppwriteException) || error.code !== 401) {
      console.error("Unable to verify Appwrite session", error);
    }
    return null;
  }
});

export function getTables() {
  return new TablesDB(createAdminClient());
}

export async function listRows<Row extends Models.Row>(tableId: string, queries: string[] = []) {
  const tables = getTables();
  const rows: Row[] = [];
  const limit = 100;
  for (;;) {
    const cursor = rows.at(-1)?.$id;
    const page = await tables.listRows<Row>({
      databaseId: DATABASE_ID,
      tableId,
      total: false,
      queries: [...queries, Query.limit(limit), ...(cursor ? [Query.cursorAfter(cursor)] : [])],
    });
    rows.push(...page.rows);
    if (page.rows.length < limit) return rows;
  }
}

export function toRecord<T extends { id: string }>(row: Models.Row & Omit<T, "id">): T {
  const { $id, $createdAt, $updatedAt, $permissions, $sequence, $databaseId, $tableId, ...data } = row;
  void [$createdAt, $updatedAt, $permissions, $sequence, $databaseId, $tableId];
  return { ...data, id: $id } as unknown as T;
}
