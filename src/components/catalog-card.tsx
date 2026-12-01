"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Download, Layers, Puzzle, Sparkles, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatPlatformLabels } from "@/lib/catalog-taxonomy";
import { formatVnd } from "@/lib/order-helper";
import type { CatalogItem, CatalogKind } from "@/lib/types";
import { CopyCommandButton } from "./copy-command-button";
import { FreeDownloadButton } from "./free-download-button";
import { OrderDialog } from "./order-dialog";

const KIND_META: Record<
  CatalogKind,
  { label: string; icon: typeof Layers; image: string }
> = {
  project: {
    label: "Dự án Web",
    icon: Layers,
    image: "/images/card-project.jpg",
  },
  tool: {
    label: "Tool",
    icon: Wrench,
    image: "/images/card-tool.jpg",
  },
  skill: {
    label: "Skill",
    icon: Sparkles,
    image: "/images/card-skill.jpg",
  },
  plugin: {
    label: "Plugin",
    icon: Puzzle,
    image: "/images/card-skill.jpg",
  },
};

interface CatalogCardProps {
  item: CatalogItem;
  showInstallBar?: boolean;
}

export function CatalogCard({ item, showInstallBar = false }: CatalogCardProps) {
  const [downloads, setDownloads] = useState(item.downloads_count);
  const meta = KIND_META[item.kind];
  const KindIcon = meta.icon;
  const coverSrc = item.banner_url?.trim() || meta.image;
  const isRemoteCover = coverSrc.startsWith("http://") || coverSrc.startsWith("https://");
  const platformLabels = formatPlatformLabels(item.compatible_platforms);
  const isFree =
    item.price_vnd === 0 || item.kind === "skill" || item.kind === "plugin";

  return (
    <article className="stagger-card flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-colors duration-200 hover:border-primary/40 focus-within:border-primary/50">
      <Link
        href={`/items/${item.slug}`}
        tabIndex={-1}
        aria-hidden
        className="relative block aspect-video w-full overflow-hidden border-b border-border bg-muted/40"
      >
        <Image
          src={coverSrc}
          alt=""
          fill
          unoptimized={isRemoteCover}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover"
        />
        <div className="absolute left-3 top-3">
          <Badge
            variant="secondary"
            className="gap-1.5 border border-border/80 bg-card/90 backdrop-blur-xs font-medium text-foreground shadow-xs"
          >
            <KindIcon className="size-3.5 text-primary" />
            {meta.label}
          </Badge>
        </div>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col justify-between p-4 sm:p-5">
        <div className="space-y-3">
          <div>
            <h3 className="text-lg font-semibold leading-snug text-foreground">
              <Link
                href={`/items/${item.slug}`}
                className="group/title flex items-start justify-between gap-2 break-words transition-colors hover:text-primary"
              >
                <span>{item.title}</span>
                <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover/title:text-primary" aria-hidden />
              </Link>
            </h3>
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {item.tagline}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <Badge variant="outline" className="text-xs font-medium text-foreground">
              {item.category}
            </Badge>
            {platformLabels.map((plat) => (
              <Badge
                key={plat}
                variant="secondary"
                className="bg-accent text-xs font-medium text-primary"
              >
                {plat}
              </Badge>
            ))}
          </div>

          {showInstallBar && item.install_command && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-1.5">
              <code className="truncate font-mono text-xs text-foreground">
                {item.install_command}
              </code>
              <CopyCommandButton
                text={item.install_command}
                label="Sao chép lệnh"
                variant="ghost"
                size="xs"
              />
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
          <div className="space-y-0.5">
            <div
              className={
                isFree
                  ? "text-sm font-semibold tabular-nums text-primary"
                  : "text-base font-semibold tabular-nums text-foreground"
              }
            >
              {isFree ? "Miễn phí" : formatVnd(item.price_vnd)}
            </div>
            <div className="inline-flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
              <Download className="size-3" />
              {downloads} lượt tải
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isFree ? (
              <FreeDownloadButton
                slug={item.slug}
                initialCount={downloads}
                downloadUrl={item.download_url}
                onCountUpdated={setDownloads}
                className="min-h-11"
              />
            ) : (
              <OrderDialog item={item} className="min-h-11" />
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
