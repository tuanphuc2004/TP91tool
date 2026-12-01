"use client";

import { useRef, useState } from "react";
import { Search, SearchX } from "lucide-react";
import { CatalogCard } from "@/components/catalog-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AI_PLATFORM_OPTIONS, matchesPlatformFilter } from "@/lib/catalog-taxonomy";
import type { AiPlatform, CatalogItem, CatalogKind } from "@/lib/types";

const all = { value: "all", label: "Tất cả" } as const;
const productKinds = [all, { value: "project", label: "Dự án Web" }, { value: "tool", label: "Tool tiện ích" }] as const;
const resourceKinds = [all, { value: "skill", label: "Skill" }, { value: "plugin", label: "Plugin" }] as const;
const prices = [
  { value: "all", label: "Mọi mức giá" },
  { value: "free", label: "Miễn phí" },
  { value: "paid", label: "Có phí" },
];
const platforms = [
  { value: "all", label: "Mọi nền tảng AI" },
  ...AI_PLATFORM_OPTIONS.filter((option) => option.id !== "all").map((option) => ({
    value: option.id,
    label: option.shortLabel,
  })),
];

function normalizeSearch(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll("đ", "d");
}

function CatalogFilter({
  label, value, options, onChange,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="w-full min-w-0 data-[size=default]:h-11">
        <SelectValue>{options.find((option) => option.value === value)?.label}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function CatalogBrowser({ items, mode }: { items: CatalogItem[]; mode: "products" | "resources" }) {
  const [kind, setKind] = useState<CatalogKind | "all">("all");
  const [category, setCategory] = useState("all");
  const [extraFilter, setExtraFilter] = useState("all");
  const [search, setSearch] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const isResources = mode === "resources";
  const kinds = isResources ? resourceKinds : productKinds;
  const terms = normalizeSearch(search.trim()).split(/\s+/).filter(Boolean);
  const withinKind = kind === "all" ? items : items.filter((item) => item.kind === kind);
  const categories = [...new Set(withinKind.map((item) => item.category).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "vi"));
  const filtered = withinKind.filter((item) => {
    if (category !== "all" && item.category !== category) return false;
    if (extraFilter !== "all") {
      if (isResources && !matchesPlatformFilter(item.compatible_platforms, extraFilter as AiPlatform)) return false;
      if (!isResources && (item.price_vnd === 0) !== (extraFilter === "free")) return false;
    }
    if (!terms.length) return true;
    const content = normalizeSearch([item.title, item.tagline, item.category, ...item.tech_stack].join(" "));
    return terms.every((term) => content.includes(term));
  });
  const isFiltered = kind !== "all" || category !== "all" || extraFilter !== "all" || terms.length > 0;

  function resetFilters() {
    setKind("all");
    setCategory("all");
    setExtraFilter("all");
    setSearch("");
    searchInput.current?.focus();
  }

  function selectKind(next: CatalogKind | "all") {
    if (category !== "all" && !items.some((item) => item.category === category && (next === "all" || item.kind === next))) {
      setCategory("all");
    }
    setKind(next);
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-border bg-card p-3.5 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,12rem)_minmax(0,12rem)]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              ref={searchInput}
              type="search"
              aria-label={isResources ? "Tìm Skill và Plugin" : "Tìm dự án và công cụ"}
              placeholder={isResources ? "Tìm Skill, Plugin hoặc công nghệ…" : "Tìm dự án, công cụ hoặc công nghệ…"}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-11 bg-background pl-9"
            />
          </div>
          <div className="grid min-w-0 grid-cols-2 gap-2 md:contents">
            <CatalogFilter label="Lọc theo danh mục" value={category} onChange={setCategory} options={[
              { value: "all", label: "Mọi danh mục" },
              ...categories.map((value) => ({ value, label: value })),
            ]} />
            <CatalogFilter label={isResources ? "Lọc nền tảng AI" : "Lọc theo mức giá"} value={extraFilter} onChange={setExtraFilter}
              options={isResources ? platforms : prices}
            />
          </div>
        </div>

        <div role="group" aria-label={isResources ? "Loại tài nguyên" : "Loại sản phẩm"} className="mt-3 flex flex-wrap gap-1 rounded-xl bg-muted p-1">
          {kinds.map(({ value, label }) => (
            <Button key={value} type="button" variant={kind === value ? "default" : "ghost"} aria-pressed={kind === value}
              onClick={() => selectKind(value)} className="h-11 flex-1 px-2 sm:flex-initial sm:px-4">
              {label}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm font-medium text-muted-foreground">
          {filtered.length} {isResources ? "tài nguyên" : "sản phẩm"}
        </p>
        {isFiltered && (
          <Button type="button" variant="ghost" className="h-11 text-primary" onClick={resetFilters}>Xóa bộ lọc</Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center">
          <SearchX className="mx-auto mb-3 size-6 text-primary" aria-hidden />
          <p className="font-semibold">
            {isFiltered ? "Không có kết quả phù hợp" : isResources ? "Kho tài nguyên đang cập nhật" : "Kho sản phẩm đang cập nhật"}
          </p>
          {isFiltered && <p className="mt-1.5 text-sm text-muted-foreground">Thử từ khóa ngắn hơn hoặc xóa bộ lọc để xem lại toàn bộ.</p>}
        </div>
      ) : (
        <section aria-label={isResources ? "Danh sách tài nguyên" : "Danh sách sản phẩm"} className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => <CatalogCard key={item.id} item={item} showInstallBar={isResources} />)}
        </section>
      )}
    </div>
  );
}
