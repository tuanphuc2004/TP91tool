import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { basename, isAbsolute, relative, resolve } from "node:path";
import { AppwriteException, Client, Query, Storage, TablesDB, Users } from "node-appwrite";
import { InputFile } from "node-appwrite/file";

const { APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, APPWRITE_API_KEY } = process.env;
const [exportPath, bannersDirectory] = process.argv.slice(2);
if (!APPWRITE_ENDPOINT || !APPWRITE_PROJECT_ID || !APPWRITE_API_KEY || !exportPath) {
  throw new Error("Set the target Appwrite credentials and pass the SQL export JSON and optional catalog-banners directory.");
}

const source = JSON.parse(await readFile(exportPath, "utf8"));
const tableIds = ["catalog_items", "orders", "project_requests", "admin_accounts"];
for (const key of [...tableIds, "users", "files"]) {
  if (!Array.isArray(source[key])) throw new Error(`Missing array in export: ${key}`);
}

const client = new Client().setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT_ID).setKey(APPWRITE_API_KEY);
const tables = new TablesDB(client);
const users = new Users(client);
const storage = new Storage(client);
const databaseId = "tp91tool";
const bucketId = "catalog-banners";
const superAdminEmail = "hoangphuc9102004@gmail.com";

const accountsByEmail = new Map(source.users.filter((user) => user.email).map((user) => [
  user.email.trim().toLowerCase(), user,
]));
const rootUser = accountsByEmail.get(superAdminEmail);
if (!rootUser || rootUser.disabled) throw new Error("The source export has no active owner account.");
if (source.users.some((user) => !user.email || (user.password_hash && !/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(user.password_hash)))) {
  throw new Error("At least one source account requires manual authentication migration.");
}
if (source.files.length && !bannersDirectory) throw new Error("Supply the extracted catalog-banners directory.");

async function findOrNull(promise) {
  try {
    return await promise;
  } catch (error) {
    if (!(error instanceof AppwriteException) || error.code !== 404) throw error;
    return null;
  }
}

const bannerUrls = new Map();
const banners = [];
for (const file of source.files) {
  const fileId = createHash("sha256").update(file.name).digest("hex").slice(0, 36);
  const path = resolve(bannersDirectory, file.name);
  const fromRoot = relative(resolve(bannersDirectory), path);
  if (!fromRoot || fromRoot.startsWith("..") || isAbsolute(fromRoot)) {
    throw new Error("A banner object has an invalid path.");
  }
  const bytes = await readFile(path);
  banners.push({ fileId, bytes, name: basename(file.name) });
  const url = new URL(`${APPWRITE_ENDPOINT.replace(/\/$/, "")}/storage/buckets/${bucketId}/files/${fileId}/view`);
  url.searchParams.set("project", APPWRITE_PROJECT_ID);
  bannerUrls.set(file.name, url.toString());
}

function migrateBannerUrl(url) {
  if (!url || !/^https?:\/\//.test(url)) return url;
  const sourceUrl = new URL(url);
  const prefix = "/storage/v1/object/public/catalog-banners/";
  if (!sourceUrl.hostname.endsWith(".supabase.co") || !sourceUrl.pathname.startsWith(prefix)) return url;
  const moved = bannerUrls.get(decodeURIComponent(sourceUrl.pathname.slice(prefix.length)));
  if (!moved) throw new Error("The storage backup is missing a catalog banner.");
  return moved;
}

const catalog = source.catalog_items.map((item) => ({ ...item, banner_url: migrateBannerUrl(item.banner_url) }));
const admins = source.admin_accounts.map((admin) => {
  const email = admin.email.trim().toLowerCase();
  const user = accountsByEmail.get(email);
  if (admin.user_id && admin.user_id !== user?.id) {
    throw new Error("A source admin references a different or missing user ID.");
  }
  return {
    ...admin, email,
    user_id: admin.user_id ?? (email === superAdminEmail ? rootUser.id : null),
  };
});
if (!admins.some((admin) => admin.email === superAdminEmail && admin.role === "super_admin" && admin.is_active)) {
  throw new Error("The source export has no active Super Admin record.");
}

for (const { name, bytes, fileId } of banners) {
  const existing = await findOrNull(storage.getFile({ bucketId, fileId }));
  if (!existing) await storage.createFile({ bucketId, fileId, file: InputFile.fromBuffer(bytes, name) });
  if (existing && existing.sizeOriginal !== bytes.length) throw new Error("A target banner differs from the backup.");
}
for (const sourceUser of source.users) {
  const userId = sourceUser.id;
  const email = sourceUser.email.trim().toLowerCase();
  const name = sourceUser.name?.slice(0, 128) || undefined;
  const existing = await findOrNull(users.get({ userId }));
  if (existing && existing.email.toLowerCase() !== email) throw new Error("An existing target user ID has a different email.");
  if (!existing) {
    if (sourceUser.password_hash) {
      await users.createBcryptUser({ userId, email, name, password: sourceUser.password_hash });
    } else {
      await users.create({ userId, email, name });
    }
  }
  if (sourceUser.email_verified && !existing?.emailVerification) {
    await users.updateEmailVerification({ userId, emailVerification: true });
  }
  if (sourceUser.disabled && existing?.status !== false) {
    await users.updateStatus({ userId, status: false });
  }
}
const datasets = { ...source, catalog_items: catalog, admin_accounts: admins };
for (const tableId of tableIds) {
  for (const { id: rowId, ...data } of datasets[tableId]) {
    await tables.upsertRow({ databaseId, tableId, rowId, data });
  }
  const result = await tables.listRows({ databaseId, tableId, queries: [Query.limit(1)] });
  if (result.total !== datasets[tableId].length) throw new Error(`Row count differs for ${tableId}`);
  console.log(`Verified ${tableId}: ${result.total}`);
}
const userCount = (await users.list({ queries: [Query.limit(1)] })).total;
const fileCount = (await storage.listFiles({ bucketId, queries: [Query.limit(1)] })).total;
if (userCount !== source.users.length || fileCount !== source.files.length) {
  throw new Error("Appwrite user or file count differs from the backup.");
}
console.log(`Verified users: ${userCount}; banners: ${fileCount}`);
