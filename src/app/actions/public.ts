"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { SEED_CATALOG_ITEMS } from "@/lib/data/seed";
import { buildVerifiedOrderPayload } from "@/lib/order-helper";
import { checkRateLimit } from "@/lib/rate-limit";
import { DATABASE_ID, isAppwriteConfigured } from "@/lib/appwrite/env";
import { getTables } from "@/lib/appwrite/server";
import { findPublishedItem } from "@/lib/data/catalog";
import {
  notifyTelegramNewOrder,
  notifyTelegramProjectRequest,
} from "@/lib/telegram";
import type { CatalogItem } from "@/lib/types";
import { createOrderSchema, createProjectRequestSchema } from "@/lib/validators";

async function getClientIp(): Promise<string> {
  try {
    const h = await headers();
    const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
    return forwarded || h.get("x-real-ip") || "local";
  } catch {
    return "local";
  }
}

export async function submitOrderAction(rawInput: unknown): Promise<
  | {
      ok: true;
      mode: "database" | "preview";
      orderId: string;
      itemTitle: string;
      amountVnd: number;
      message: string;
    }
  | { ok: false; error: string }
> {
  const ip = await getClientIp();
  if (!checkRateLimit(`order:${ip}`, 8, 60_000).allowed) {
    return { ok: false, error: "Bạn gửi thao tác quá nhanh, vui lòng thử lại sau 1 phút." };
  }

  const parsed = createOrderSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu đơn hàng không hợp lệ." };
  }

  const configured = isAppwriteConfigured();
  let item: CatalogItem | null = null;

  if (configured) {
    const field = z.string().uuid().safeParse(parsed.data.itemId).success ? "$id" : "slug";
    try {
      item = await findPublishedItem(field, parsed.data.itemId);
    } catch (error) {
      console.error("Appwrite order item lookup failed", error);
      return { ok: false, error: "Không thể kết nối máy chủ dữ liệu." };
    }
  } else {
    item =
      SEED_CATALOG_ITEMS.find(
        (i) => (i.id === parsed.data.itemId || i.slug === parsed.data.itemId) && i.published
      ) ?? null;
  }

  const verified = buildVerifiedOrderPayload(item, parsed.data);
  if (!verified.ok) {
    return { ok: false, error: verified.error };
  }

  if (!configured) {
    const previewOrderId = `PREVIEW-${Date.now().toString().slice(-6)}`;
    await notifyTelegramNewOrder({
      mode: "preview",
      orderId: previewOrderId,
      itemTitle: verified.payload.item_title,
      amountVnd: verified.payload.amount_vnd,
      customerName: verified.payload.customer_name,
      contactChannel: verified.payload.contact_channel,
      customerContact: verified.payload.customer_contact,
      note: verified.payload.note,
    });
    return {
      ok: true,
      mode: "preview",
      orderId: previewOrderId,
      itemTitle: verified.payload.item_title,
      amountVnd: verified.payload.amount_vnd,
      message:
        "Đã tạo bản xem trước đơn hàng (Appwrite chưa gắn biến môi trường). Bạn có thể nhắn trực tiếp qua Zalo, Telegram hoặc Email bên dưới.",
    };
  }

  const orderId = crypto.randomUUID();
  try {
    await getTables().createRow({
      databaseId: DATABASE_ID, tableId: "orders", rowId: orderId,
      data: { ...verified.payload, status: "pending", created_at: new Date().toISOString() },
    });
  } catch (error) {
    console.error("Insert order failed", error);
    return { ok: false, error: "Không thể lưu đơn hàng lúc này. Vui lòng thử lại hoặc liên hệ trực tiếp." };
  }

  await notifyTelegramNewOrder({
    mode: "database",
    orderId,
    itemTitle: verified.payload.item_title,
    amountVnd: verified.payload.amount_vnd,
    customerName: verified.payload.customer_name,
    contactChannel: verified.payload.contact_channel,
    customerContact: verified.payload.customer_contact,
    note: verified.payload.note,
  });

  revalidatePath("/admin");
  return {
    ok: true,
    mode: "database",
    orderId,
    itemTitle: verified.payload.item_title,
    amountVnd: verified.payload.amount_vnd,
    message: "Đã ghi nhận đơn hàng thành công! Hãy nhắn mã đơn qua kênh bạn chọn để nhận bàn giao nhanh.",
  };
}

export async function trackFreeDownloadAction(slug: string): Promise<
  | { ok: true; downloadUrl: string | null; downloadsCount: number | null }
  | { ok: false; error: string }
> {
  if (!slug || slug.length > 100) {
    return { ok: false, error: "Slug sản phẩm không hợp lệ." };
  }

  if (!isAppwriteConfigured()) {
    const seed = SEED_CATALOG_ITEMS.find(
      (i) => i.slug === slug && i.published && (i.price_vnd === 0 || i.kind === "skill" || i.kind === "plugin")
    );
    if (!seed) return { ok: false, error: "Không tìm thấy tài nguyên miễn phí." };
    return {
      ok: true,
      downloadUrl: seed.download_url,
      downloadsCount: seed.downloads_count + 1,
    };
  }

  let item: CatalogItem | null;
  let newCount: number;
  try {
    item = await findPublishedItem("slug", slug);
    if (!item || (item.price_vnd > 0 && item.kind !== "skill" && item.kind !== "plugin")) {
      return { ok: false, error: "Tài nguyên không khả dụng để tải miễn phí." };
    }
    const updated = await getTables().incrementRowColumn({
      databaseId: DATABASE_ID, tableId: "catalog_items", rowId: item.id,
      column: "downloads_count", value: 1,
    });
    newCount = Number(updated.downloads_count);
  } catch (error) {
    console.error("Appwrite download count failed", error);
    return { ok: false, error: "Không thể ghi nhận lượt tải lúc này." };
  }

  revalidatePath("/skills");
  revalidatePath("/marketplace");
  revalidatePath(`/items/${slug}`);

  return {
    ok: true,
    downloadUrl: item.download_url,
    downloadsCount: newCount,
  };
}

export async function submitProjectRequestAction(rawInput: unknown): Promise<
  | {
      ok: true;
      mode: "database" | "preview";
      requestId: string;
      message: string;
    }
  | { ok: false; error: string }
> {
  const ip = await getClientIp();
  if (!checkRateLimit(`request:${ip}`, 6, 60_000).allowed) {
    return { ok: false, error: "Bạn vừa gửi yêu cầu, vui lòng chờ 1 phút trước khi gửi tiếp." };
  }

  const parsed = createProjectRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Thông tin yêu cầu dự án chưa hợp lệ.",
    };
  }

  if (!isAppwriteConfigured()) {
    const previewRequestId = `REQ-${Date.now().toString().slice(-6)}`;
    await notifyTelegramProjectRequest({
      mode: "preview",
      requestId: previewRequestId,
      servicePackage: parsed.data.servicePackage,
      customerName: parsed.data.customerName,
      contactChannel: parsed.data.contactChannel,
      customerContact: parsed.data.customerContact,
      budgetRange: parsed.data.budgetRange,
      timeline: parsed.data.timeline,
      selectedFeatures: parsed.data.selectedFeatures,
      description: parsed.data.description,
      referenceUrl: parsed.data.referenceUrl ?? null,
    });
    return {
      ok: true,
      mode: "preview",
      requestId: previewRequestId,
      message:
        "Đã ghi nhận bản xem trước yêu cầu (chưa gắn env Appwrite). Bạn có thể gửi trực tiếp thông tin này qua Zalo, Telegram hoặc Email.",
    };
  }

  const requestId = crypto.randomUUID();
  try {
    await getTables().createRow({
      databaseId: DATABASE_ID, tableId: "project_requests", rowId: requestId,
      data: {
        service_package: parsed.data.servicePackage,
        customer_name: parsed.data.customerName,
        contact_channel: parsed.data.contactChannel,
        customer_contact: parsed.data.customerContact,
        budget_range: parsed.data.budgetRange,
        timeline: parsed.data.timeline,
        selected_features: parsed.data.selectedFeatures,
        description: parsed.data.description,
        reference_url: parsed.data.referenceUrl ?? null,
        status: "new",
        created_at: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Insert project request failed", error);
    return { ok: false, error: "Không thể gửi yêu cầu lúc này. Vui lòng liên hệ trực tiếp qua Zalo hoặc Email." };
  }

  await notifyTelegramProjectRequest({
    mode: "database",
    requestId,
    servicePackage: parsed.data.servicePackage,
    customerName: parsed.data.customerName,
    contactChannel: parsed.data.contactChannel,
    customerContact: parsed.data.customerContact,
    budgetRange: parsed.data.budgetRange,
    timeline: parsed.data.timeline,
    selectedFeatures: parsed.data.selectedFeatures,
    description: parsed.data.description,
    referenceUrl: parsed.data.referenceUrl ?? null,
  });

  revalidatePath("/admin");
  return {
    ok: true,
    mode: "database",
    requestId,
    message: "Đã gửi yêu cầu làm web thành công! Tôi sẽ phản hồi báo giá và lộ trình chi tiết sớm nhất.",
  };
}
