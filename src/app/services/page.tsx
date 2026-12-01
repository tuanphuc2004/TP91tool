import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ServicesWorkspace } from "@/components/services-workspace";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE_CONFIG } from "@/lib/site-config";
import { estimateProjectScope } from "@/lib/validators";

export const metadata: Metadata = {
  title: "Nhận làm Web theo yêu cầu",
  description: "Ước tính phạm vi và gửi yêu cầu thiết kế, lập trình website trên hạ tầng miễn phí Vercel + Appwrite.",
};

type ServicesPageProps = {
  searchParams: Promise<{ package?: string | string[]; features?: string | string[] }>;
};

async function ServicesContent({ searchParams }: ServicesPageProps) {
  const query = await searchParams;
  const servicePackage = SITE_CONFIG.servicePackages.find((option) => option.id === query.package)?.id;
  if (!servicePackage) return <ServicesWorkspace />;

  const requestedFeatures = typeof query.features === "string" ? query.features.split(",") : [];
  const selectedFeatures = SITE_CONFIG.estimatorFeatures.filter((feature) => requestedFeatures.includes(feature.id)).map((feature) => feature.id);
  const { suggestedBudget, estimatedDays } = estimateProjectScope(servicePackage, selectedFeatures);

  return (
    <ServicesWorkspace
      key={servicePackage + ":" + selectedFeatures.join(",")}
      initialSelection={{ servicePackage, selectedFeatures, budgetRange: suggestedBudget, estimatedDays }}
    />
  );
}

export default function ServicesPage({ searchParams }: ServicesPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6">
        <div className="mb-10 space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Dịch vụ Nhận làm Web theo yêu cầu
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Chọn gói chức năng phù hợp để ước tính thời gian và gửi yêu cầu xây dựng website tối ưu chi phí vận hành 0đ.
          </p>
          <div className="flex flex-wrap gap-2 pt-3">
            <Button asChild className="h-11"><Link href="#request-form">Đi tới biểu mẫu</Link></Button>
            <Button asChild variant="outline" className="h-11"><Link href="#estimator">Ước tính trước</Link></Button>
          </div>
        </div>

        <Suspense fallback={<Skeleton className="h-72 w-full rounded-2xl" />}>
          <ServicesContent searchParams={searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
