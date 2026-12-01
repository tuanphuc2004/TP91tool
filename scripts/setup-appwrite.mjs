import { Client, Permission, Role, Storage, TablesDB } from "node-appwrite";

const { APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, APPWRITE_API_KEY } = process.env;
if (!APPWRITE_ENDPOINT || !APPWRITE_PROJECT_ID || !APPWRITE_API_KEY) {
  throw new Error("Set APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID and a schema provisioning APPWRITE_API_KEY");
}

const client = new Client().setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT_ID).setKey(APPWRITE_API_KEY);
const tables = new TablesDB(client);
const storage = new Storage(client);
const databaseId = "tp91tool";
const bucketId = "catalog-banners";

const schema = {
  catalog_items: {
    columns: {
      slug: 128, kind: 32, title: 256, tagline: "text", description: "text", price_vnd: "integer",
      category: 128, compatible_platforms: [32], tech_stack: [128], features: ["text"], demo_key: 64,
      demo_url: "text", banner_url: "text", install_command: "text", download_url: "text",
      skill_markdown: "text", downloads_count: "integer", featured: "boolean", published: "boolean",
      created_at: "datetime", updated_at: "datetime",
    },
    indexes: [
      ["unique_slug", "unique", ["slug"]],
      ["public_catalog", "key", ["published", "featured", "created_at"]],
      ["catalog_created", "key", ["created_at"]],
    ],
  },
  orders: {
    columns: {
      item_id: 36, item_title: 256, amount_vnd: "integer", customer_name: 128, contact_channel: 32,
      customer_contact: 256, note: "text", status: 32, created_at: "datetime",
    },
    indexes: [["orders_created", "key", ["created_at"]]],
  },
  project_requests: {
    columns: {
      service_package: 32, customer_name: 128, contact_channel: 32, customer_contact: 256,
      budget_range: 128, timeline: 128, selected_features: [128], description: "text",
      reference_url: "text", status: 32, created_at: "datetime",
    },
    indexes: [["requests_created", "key", ["created_at"]]],
  },
  admin_accounts: {
    columns: {
      user_id: 36, email: 254, display_name: 128, role: 32, permissions: [32], is_active: "boolean",
      created_by: 254, created_at: "datetime", updated_at: "datetime",
    },
    indexes: [["unique_email", "unique", ["email"]]],
  },
};

const alreadyExists = async (operation) => {
  try {
    return await operation();
  } catch (error) {
    if (error.code !== 409) throw error;
  }
};

await alreadyExists(() => tables.create({ databaseId, name: "TP91tool" }));
for (const [tableId, { columns, indexes }] of Object.entries(schema)) {
  const definitions = Object.entries(columns).map(([key, declaration]) => {
    const [type] = [declaration].flat();
    const property = { key, required: false, array: Array.isArray(declaration) };
    if (typeof type === "number") return { ...property, type: "varchar", size: type };
    if (type === "integer") return { ...property, type, min: 0 };
    return { ...property, type };
  });
  await alreadyExists(() => tables.createTable({
    databaseId, tableId, name: tableId, permissions: [], rowSecurity: false,
    columns: definitions,
    indexes: indexes.map(([key, type, attributes]) => ({ key, type, attributes })),
  }));
  for (let attempt = 0; ; attempt++) {
    const table = await tables.getTable({ databaseId, tableId });
    const properties = [...table.columns, ...table.indexes];
    if (properties.some((entry) => entry.status === "failed" || entry.status === "stuck")) {
      throw new Error(`Schema provisioning failed in ${tableId}`);
    }
    if (properties.length === definitions.length + indexes.length && properties.every((entry) => entry.status === "available")) break;
    if (attempt >= 45) throw new Error(`Schema provisioning timed out in ${tableId}`);
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  console.log(`Ready: ${tableId}`);
}

await alreadyExists(() => storage.createBucket({
  bucketId, name: "Catalog banners",
  permissions: [Permission.read(Role.any())], fileSecurity: false,
  maximumFileSize: 5 * 1024 * 1024, allowedFileExtensions: ["jpg", "jpeg", "png", "webp", "gif", "svg"],
}));
console.log(`Ready: ${bucketId}`);
