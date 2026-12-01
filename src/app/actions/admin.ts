"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { AppwriteException, Query, Storage, Users } from "node-appwrite";
import { InputFile } from "node-appwrite/file";
import { signOutAction } from "./auth";
import { getCurrentAdminActor } from "@/lib/data/catalog";
import {
  canManageTargetAdmin,
  hasAdminPermission,
  isSuperAdminEmail,
} from "@/lib/auth";
import { BANNER_BUCKET_ID, DATABASE_ID, getAppwriteEnv, isAppwriteConfigured } from "@/lib/appwrite/env";
import { createAdminClient, getTables } from "@/lib/appwrite/server";
import type { AdminRow } from "@/lib/appwrite/authorization";
import type { AdminPermission } from "@/lib/types";
import {
  adminUpsertSubAdminSchema,
  catalogItemInputSchema,
  orderStatusSchema,
  requestStatusSchema,
} from "@/lib/validators";

async function requirePermission(permission: AdminPermission | "manage_admins") {
  if (!isAppwriteConfigured()) {
    return { ok: false as const, error: "Chưa cấu hình biến môi trường Appwrite." };
  }
  const actor = await getCurrentAdminActor();
  if (!actor) {
    return { ok: false as const, error: "Bạn không có quyền quản trị hệ thống." };
  }

  if (permission === "manage_admins") {
    if (!actor.isSuperAdmin) {
      return {
        ok: false as const,
        error: "Chỉ tài khoản Super Admin cao nhất mới có quyền quản lý phân quyền Admin.",
      };
    }
  } else if (!hasAdminPermission(actor, permission)) {
    return {
      ok: false as const,
      error: "Tài khoản của bạn chưa được cấp quyền thao tác mục này.",
    };
  }

  return { ok: true as const, tables: getTables(), actor };
}

export async function adminUpsertItemAction(
  rawInput: unknown
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await requirePermission("catalog");
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = catalogItemInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu sản phẩm chưa hợp lệ." };
  }

  const payload = {
    slug: parsed.data.slug,
    kind: parsed.data.kind,
    title: parsed.data.title,
    tagline: parsed.data.tagline,
    description: parsed.data.description,
    price_vnd: parsed.data.price_vnd,
    category: parsed.data.category,
    compatible_platforms: parsed.data.compatible_platforms,
    tech_stack: parsed.data.tech_stack,
    features: parsed.data.features,
    demo_key: parsed.data.demo_key,
    demo_url: parsed.data.demo_url ?? null,
    banner_url: parsed.data.banner_url ?? null,
    install_command: parsed.data.install_command || null,
    download_url: parsed.data.download_url ?? null,
    skill_markdown: parsed.data.skill_markdown || null,
    featured: parsed.data.featured,
    published: parsed.data.published,
  };

  const now = new Date().toISOString();
  const target = { databaseId: DATABASE_ID, tableId: "catalog_items" };
  try {
    if (parsed.data.id) {
      await auth.tables.updateRow({ ...target, rowId: parsed.data.id, data: { ...payload, updated_at: now } });
    } else {
      await auth.tables.createRow({
        ...target, rowId: crypto.randomUUID(),
        data: { ...payload, downloads_count: 0, created_at: now, updated_at: now },
      });
    }
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 409) {
      return { ok: false, error: "Slug này đã được sử dụng." };
    }
    console.error("Admin save item failed", error);
    return { ok: false, error: "Không thể lưu mục này." };
  }

  revalidatePath("/");
  revalidatePath("/marketplace");
  revalidatePath("/skills");
  revalidatePath("/admin");
  revalidatePath(`/items/${parsed.data.slug}`);
  return { ok: true };
}

export async function adminDeleteItemAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await requirePermission("catalog");
  if (!auth.ok) return { ok: false, error: auth.error };

  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "ID không hợp lệ." };
  }

  try {
    await auth.tables.deleteRow({ databaseId: DATABASE_ID, tableId: "catalog_items", rowId: id });
  } catch (error) {
    console.error("Admin delete item failed", error);
    return { ok: false, error: "Không thể xóa mục này." };
  }

  revalidatePath("/");
  revalidatePath("/marketplace");
  revalidatePath("/skills");
  revalidatePath("/admin");
  return { ok: true };
}

export async function adminUpdateOrderStatusAction(
  id: string,
  status: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await requirePermission("orders");
  if (!auth.ok) return { ok: false, error: auth.error };

  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "Mã đơn không hợp lệ." };
  }
  const parsedStatus = orderStatusSchema.safeParse(status);
  if (!parsedStatus.success) {
    return { ok: false, error: "Trạng thái đơn không hợp lệ." };
  }

  try {
    await auth.tables.updateRow({
      databaseId: DATABASE_ID, tableId: "orders", rowId: id, data: { status: parsedStatus.data },
    });
  } catch (error) {
    console.error("Update order status failed", error);
    return { ok: false, error: "Không thể cập nhật trạng thái đơn." };
  }

  revalidatePath("/admin");
  return { ok: true };
}

export async function adminUpdateRequestStatusAction(
  id: string,
  status: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await requirePermission("requests");
  if (!auth.ok) return { ok: false, error: auth.error };

  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "Mã yêu cầu không hợp lệ." };
  }
  const parsedStatus = requestStatusSchema.safeParse(status);
  if (!parsedStatus.success) {
    return { ok: false, error: "Trạng thái yêu cầu không hợp lệ." };
  }

  try {
    await auth.tables.updateRow({
      databaseId: DATABASE_ID, tableId: "project_requests", rowId: id, data: { status: parsedStatus.data },
    });
  } catch (error) {
    console.error("Update request status failed", error);
    return { ok: false, error: "Không thể cập nhật trạng thái yêu cầu." };
  }

  revalidatePath("/admin");
  return { ok: true };
}

export async function adminUpsertSubAdminAction(
  rawInput: unknown
): Promise<{ ok: true; notice?: string } | { ok: false; error: string }> {
  const auth = await requirePermission("manage_admins");
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = adminUpsertSubAdminSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dữ liệu tài khoản admin chưa hợp lệ.",
    };
  }

  if (!canManageTargetAdmin(auth.actor.email, parsed.data.email)) {
    return {
      ok: false,
      error: "Không thể chỉnh sửa hoặc ghi đè quyền tài khoản Super Admin cao nhất.",
    };
  }

  const { id, email, displayName, permissions, isActive, password } = parsed.data;
  const target = { databaseId: DATABASE_ID, tableId: "admin_accounts" };
  const now = new Date().toISOString();
  const changes = { display_name: displayName || null, permissions, is_active: isActive, updated_at: now };
  try {
    const existing = id
      ? await auth.tables.getRow<AdminRow>({ ...target, rowId: id })
      : (await auth.tables.listRows<AdminRow>({
          ...target, queries: [Query.equal("email", email), Query.limit(1)],
        })).rows[0];
    if (existing && (isSuperAdminEmail(existing.email) || existing.role === "super_admin")) {
      return { ok: false, error: "Không thể sửa tài khoản Super Admin cao nhất." };
    }

    let newUserId: string | null = null;
    let notice: string | undefined;
    if (!id && password && !existing?.user_id) {
      const users = new Users(createAdminClient());
      try {
        const user = await users.create({ userId: crypto.randomUUID(), email, password, name: displayName || undefined });
        newUserId = user.$id;
        notice = "Đã tạo tài khoản đăng nhập mới và cấp quyền Admin.";
      } catch (error) {
        if (!(error instanceof AppwriteException) || error.code !== 409) throw error;
        notice = "Đã cấp quyền cho email có sẵn. Tài khoản cần xác minh email trước khi dùng quyền Admin.";
      }
    }

    if (existing) {
      await auth.tables.updateRow({
        ...target, rowId: existing.$id,
        data: { ...changes, ...(newUserId ? { user_id: newUserId } : {}) },
      });
    } else {
      await auth.tables.createRow({
        ...target, rowId: crypto.randomUUID(),
        data: {
          ...changes, email, role: "admin", user_id: newUserId,
          created_by: auth.actor.email, created_at: now,
        },
      });
    }
    revalidatePath("/admin");
    return { ok: true, notice };
  } catch (error) {
    console.error("Appwrite admin account update failed", error);
    return { ok: false, error: "Không thể lưu phân quyền Admin." };
  }
}

export async function adminDeleteSubAdminAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await requirePermission("manage_admins");
  if (!auth.ok) return { ok: false, error: auth.error };
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "ID tài khoản không hợp lệ." };
  }

  const target = { databaseId: DATABASE_ID, tableId: "admin_accounts", rowId: id };
  try {
    const record = await auth.tables.getRow<AdminRow>(target);
    if (record.role === "super_admin" || !canManageTargetAdmin(auth.actor.email, record.email)) {
      return { ok: false, error: "Không thể xóa tài khoản Super Admin cao nhất." };
    }
    await auth.tables.deleteRow(target);
  } catch (error) {
    console.error("Appwrite admin account deletion failed", error);
    return { ok: false, error: "Không thể xóa tài khoản admin này." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

const ALLOWED_BANNER_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

const MAX_BANNER_BYTES = 5 * 1024 * 1024;

export async function adminUploadBannerAction(
  formData: FormData
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const auth = await requirePermission("catalog");
  if (!auth.ok) return { ok: false, error: auth.error };

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { ok: false, error: "Không tìm thấy tệp ảnh hợp lệ." };
  }

  const ext = ALLOWED_BANNER_MIME[file.type];
  if (!ext) {
    return {
      ok: false,
      error: "Chỉ hỗ trợ ảnh JPG, PNG, WebP, GIF hoặc SVG.",
    };
  }

  if (file.size <= 0 || file.size > MAX_BANNER_BYTES) {
    return { ok: false, error: "Dung lượng ảnh tối đa là 5MB." };
  }

  const rawSlug = String(formData.get("slug") ?? "banner")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const safeBase = rawSlug || "banner";
  const fileId = crypto.randomUUID();
  try {
    await new Storage(createAdminClient()).createFile({
      bucketId: BANNER_BUCKET_ID,
      fileId,
      file: InputFile.fromBuffer(Buffer.from(await file.arrayBuffer()), `${safeBase}.${ext}`),
    });
    const { endpoint, project } = getAppwriteEnv();
    const url = new URL(`${endpoint}/storage/buckets/${BANNER_BUCKET_ID}/files/${fileId}/view`);
    url.searchParams.set("project", project);
    return { ok: true, url: url.toString() };
  } catch (error) {
    console.error("Appwrite banner upload failed", error);
    return { ok: false, error: "Không thể tải ảnh lên Appwrite Storage." };
  }
}

export async function adminSignOutAction(): Promise<void> {
  await signOutAction();
  redirect("/");
}
