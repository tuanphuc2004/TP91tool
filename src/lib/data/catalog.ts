import { connection } from "next/server";
import { Query } from "node-appwrite";
import type { Models } from "node-appwrite";
import { SEED_CATALOG_ITEMS } from "./seed";
import { isAppwriteConfigured, DATABASE_ID } from "../appwrite/env";
import { getTables, listRows, toRecord } from "../appwrite/server";
import { canReadAdminSection, getCurrentAdminActor } from "../appwrite/authorization";
import type { AdminRow } from "../appwrite/authorization";
import type { AdminAccountRecord, CatalogItem, CatalogKind, OrderRecord, ProjectRequestRecord } from "../types";

export { getCurrentAdminActor } from "../appwrite/authorization";

type CatalogRow = Models.Row & Omit<CatalogItem, "id">;
type OrderRow = Models.Row & Omit<OrderRecord, "id">;
type RequestRow = Models.Row & Omit<ProjectRequestRecord, "id">;

export interface CatalogFilter {
  kinds?: CatalogKind[];
  pricing?: "all" | "free" | "paid";
  featuredOnly?: boolean;
  search?: string;
}

function filterItems(items: CatalogItem[], filter?: CatalogFilter): CatalogItem[] {
  if (!filter) return items;
  return items.filter((item) => {
    if (filter.kinds && filter.kinds.length > 0 && !filter.kinds.includes(item.kind)) {
      return false;
    }
    if (filter.pricing === "free" && item.price_vnd !== 0) return false;
    if (filter.pricing === "paid" && item.price_vnd === 0) return false;
    if (filter.featuredOnly && !item.featured) return false;
    if (filter.search && filter.search.trim().length > 0) {
      const q = filter.search.trim().toLowerCase();
      const hay = `${item.title} ${item.tagline} ${item.category} ${item.tech_stack.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export async function getPublishedItems(filter?: CatalogFilter): Promise<CatalogItem[]> {
  const seed = () => filterItems(SEED_CATALOG_ITEMS.filter((item) => item.published), filter);
  if (!isAppwriteConfigured()) return seed();

  await connection();
  try {
    const rows = await listRows<CatalogRow>("catalog_items", [
      Query.equal("published", true),
      Query.orderDesc("featured"),
      Query.orderDesc("created_at"),
    ]);
    return filterItems(rows.map(toRecord<CatalogItem>), filter);
  } catch (error) {
    console.error("Failed to read Appwrite catalog", error);
    return seed();
  }
}

export async function findPublishedItem(field: "slug" | "$id", value: string) {
  const { rows } = await getTables().listRows<CatalogRow>({
    databaseId: DATABASE_ID,
    tableId: "catalog_items",
    queries: [Query.equal(field, value), Query.equal("published", true), Query.limit(1)],
  });
  return rows[0] ? toRecord<CatalogItem>(rows[0]) : null;
}

export async function getItemBySlug(slug: string): Promise<CatalogItem | null> {
  if (!isAppwriteConfigured()) {
    return SEED_CATALOG_ITEMS.find((item) => item.slug === slug && item.published) ?? null;
  }
  await connection();
  try {
    return await findPublishedItem("slug", slug);
  } catch (error) {
    console.error("Failed to read published Appwrite item", error);
    return null;
  }
}

export async function getAllItemsForAdmin(): Promise<CatalogItem[]> {
  if (!(await canReadAdminSection("catalog"))) return [];
  return (await listRows<CatalogRow>("catalog_items", [Query.orderDesc("created_at")])).map(toRecord<CatalogItem>);
}

export async function getOrdersForAdmin(): Promise<OrderRecord[]> {
  if (!(await canReadAdminSection("orders"))) return [];
  return (await listRows<OrderRow>("orders", [Query.orderDesc("created_at")])).map(toRecord<OrderRecord>);
}

export async function getProjectRequestsForAdmin(): Promise<ProjectRequestRecord[]> {
  if (!(await canReadAdminSection("requests"))) return [];
  return (await listRows<RequestRow>("project_requests", [Query.orderDesc("created_at")])).map(toRecord<ProjectRequestRecord>);
}

export async function getAdminAccountsForSuperAdmin() {
  if (!(await getCurrentAdminActor())?.isSuperAdmin) {
    return { accounts: [], migrationReady: false };
  }
  try {
    const rows = await listRows<AdminRow>("admin_accounts");
    const accounts = rows.map(toRecord<AdminAccountRecord>).sort((a, b) =>
      b.role.localeCompare(a.role) || a.created_at.localeCompare(b.created_at)
    );
    return { accounts, migrationReady: true };
  } catch (error) {
    console.error("Failed to read Appwrite admin accounts", error);
    return { accounts: [], migrationReady: false };
  }
}
