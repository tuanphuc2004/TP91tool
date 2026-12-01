import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Code2, ImageIcon, LayoutGrid, Package, Puzzle, Wrench } from "lucide-react";
import { CatalogCard } from "@/components/catalog-card";
import { CatalogGridSkeleton } from "@/components/catalog-skeleton";
import { CopyCommandButton } from "@/components/copy-command-button";
import { FreeDownloadButton } from "@/components/free-download-button";
import { ProjectEstimator } from "@/components/project-estimator";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getPublishedItems } from "@/lib/data/catalog";

const destinations = [
  { href: "/marketplace", title: "Dự án & Tool", description: "Mã nguồn và công cụ có sẵn", icon: LayoutGrid },
  { href: "/tools", title: "Tiện ích 0đ", description: "Nén và đổi kích thước ảnh", icon: ImageIcon },
  { href: "/skills", title: "Skill & Plugin", description: "Tài nguyên AI miễn phí", icon: Puzzle },
  { href: "/services", title: "Nhận làm Web", description: "Ước tính và gửi yêu cầu", icon: Wrench },
] as const;

const serviceSteps = [
  { title: "Ước tính phạm vi", description: "Chọn loại website và các tính năng cần có." },
  { title: "Chốt giải pháp", description: "Thống nhất giao diện, chức năng và tiến độ." },
  { title: "Bàn giao mã nguồn", description: "Nhận mã qua GitHub và cấu hình triển khai." },
] as const;

async function FeaturedProjects() {
  const items = await getPublishedItems({ kinds: ["project", "tool"] });

  if (!items.length) {
    return <p className="rounded-2xl border border-border bg-card p-6 text-muted-foreground">Kho đang cập nhật sản phẩm.</p>;
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.slice(0, 3).map((item) => <CatalogCard key={item.id} item={item} />)}
    </div>
  );
}

async function FeaturedSkills() {
  const skills = await getPublishedItems({ kinds: ["skill", "plugin"] });
  const highlight = skills.find((skill) => skill.kind === "plugin") ?? skills[0];

  if (!highlight) {
    return <p className="rounded-2xl border border-border bg-card p-6 text-muted-foreground">Kho đang cập nhật tài nguyên.</p>;
  }

  const otherSkills = skills.filter((skill) => skill.id !== highlight.id).slice(0, 3);

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <article className="flex min-w-0 flex-col items-start rounded-2xl bg-accent p-5 sm:p-7 lg:col-span-2">
        <Badge variant="secondary" className="bg-card text-accent-foreground">
          {highlight.kind === "plugin" ? "Plugin nổi bật" : "Skill nổi bật"}
        </Badge>
        <h3 className="mt-4 text-xl font-bold tracking-tight">
          <Link href={`/items/${highlight.slug}`} className="hover:text-primary">{highlight.title}</Link>
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{highlight.tagline}</p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
          <FreeDownloadButton slug={highlight.slug} initialCount={highlight.downloads_count} downloadUrl={highlight.download_url} />
          <Button asChild variant="outline" size="sm">
            <Link href={`/items/${highlight.slug}`}>Xem tài liệu</Link>
          </Button>
        </div>
      </article>

      {otherSkills.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card lg:col-span-3">
          {otherSkills.map((skill) => (
            <li key={skill.id} className="flex flex-wrap items-center gap-3 p-4 sm:flex-nowrap sm:px-5">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                  {skill.kind === "plugin" ? <Puzzle className="size-4" aria-hidden /> : <Code2 className="size-4" aria-hidden />}
                </span>
                <div className="min-w-0">
                  <Link href={`/items/${skill.slug}`} className="block font-semibold leading-snug hover:text-primary">
                    {skill.title}
                  </Link>
                  <p className="mt-1 line-clamp-2 text-sm leading-snug text-muted-foreground">{skill.tagline}</p>
                </div>
              </div>
              {skill.install_command && (
                <CopyCommandButton text={skill.install_command} label="Sao chép lệnh" size="xs" />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <SiteHeader />

      <main className="flex-1">
        <section aria-labelledby="home-title" className="border-b border-border bg-card">
          <div className="mx-auto max-w-7xl px-4 pt-5 pb-6 sm:px-6 sm:pt-8 lg:pt-10">
            <div className="grid items-center gap-6 overflow-hidden rounded-3xl border border-primary/10 bg-[#edf3ff] p-6 sm:p-9 lg:grid-cols-[1fr_1.08fr] lg:gap-10 lg:p-10 xl:p-12">
              <div className="min-w-0">
                <h1 id="home-title" className="max-w-xl text-[clamp(2.05rem,4.65vw,3.85rem)] leading-[1.12] font-extrabold tracking-[-0.055em] text-foreground">
                  Dự án web và tool <span className="block text-primary">sẵn sàng để dùng.</span>
                </h1>
                <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Khám phá mã nguồn và công cụ có sẵn, tải Skill AI miễn phí hoặc đặt làm website theo nhu cầu.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Button asChild size="lg" className="h-11 px-5">
                    <Link href="/marketplace">Khám phá kho sản phẩm</Link>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="h-11 border-primary/15 bg-card px-5">
                    <Link href="/services#request-form">Đặt làm Web</Link>
                  </Button>
                </div>
              </div>

              <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-white/65 bg-[#d9e5f8] shadow-[0_16px_38px_-22px_#214b92] lg:aspect-[16/10]">
                <Image
                  src="/images/hero-showcase.jpg"
                  alt=""
                  fill
                  preload
                  sizes="(min-width: 1280px) 576px, (min-width: 1024px) 49vw, calc(100vw - 96px)"
                  className="object-cover"
                />
              </div>
            </div>

            <nav aria-label="Khám phá TP91tool" className="mt-4 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
              {destinations.map(({ href, title, description, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="group flex min-w-0 items-center gap-3 bg-card p-3.5 transition-colors hover:bg-accent focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary sm:p-4"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                    <Icon className="size-[19px]" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{title}</span>
                    <span className="block text-xs leading-relaxed text-muted-foreground">{description}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-primary opacity-60 group-hover:opacity-100" aria-hidden />
                </Link>
              ))}
            </nav>
          </div>
        </section>

        <section aria-labelledby="featured-title" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="featured-title" className="text-2xl font-extrabold tracking-tight sm:text-3xl">Dự án & Tool nổi bật</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">Mẫu website, mã nguồn và tiện ích có thể dùng ngay.</p>
            </div>
            <Button asChild variant="outline"><Link href="/marketplace">Xem toàn bộ kho</Link></Button>
          </div>
          <Suspense fallback={<CatalogGridSkeleton count={3} />}>
            <FeaturedProjects />
          </Suspense>
        </section>

        <section aria-labelledby="skills-title" className="border-y border-border bg-card">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="skills-title" className="text-2xl font-extrabold tracking-tight sm:text-3xl">Kho Skill & Plugin miễn phí</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">Đọc hướng dẫn và sao chép lệnh cài đặt cho công cụ AI bạn dùng.</p>
              </div>
              <Button asChild variant="outline"><Link href="/skills">Tất cả Skill & Plugin</Link></Button>
            </div>
            <Suspense fallback={<CatalogGridSkeleton count={2} />}>
              <FeaturedSkills />
            </Suspense>
          </div>
        </section>

        <section aria-labelledby="service-title" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-6 grid gap-6 rounded-2xl bg-[#14274d] px-5 py-7 text-white sm:p-9 lg:grid-cols-[1fr_0.95fr] lg:gap-14">
            <div>
              <h2 id="service-title" className="text-2xl font-extrabold tracking-tight sm:text-3xl">Nhận làm Web theo yêu cầu</h2>
              <p className="mt-3 max-w-md text-base leading-relaxed text-blue-100">
                Dùng bộ ước tính bên dưới để chọn chức năng, xem thời gian bàn giao và ngân sách tham khảo.
              </p>
              <Button asChild size="lg" className="mt-5 h-11 bg-white text-[#14274d] hover:bg-blue-100">
                <Link href="/services#request-form">Gửi yêu cầu làm web</Link>
              </Button>
            </div>
            <ol className="divide-y divide-white/20 border-t border-white/20 lg:border-t-0">
              {serviceSteps.map((step) => (
                <li key={step.title} className="flex items-start gap-3 py-3">
                  <Package className="mt-1 size-4 shrink-0 text-blue-200" aria-hidden />
                  <div>
                    <h3 className="text-sm font-semibold">{step.title}</h3>
                    <p className="mt-1 text-sm text-blue-100">{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <ProjectEstimator />
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
