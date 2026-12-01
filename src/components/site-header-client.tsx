"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ImageIcon, LayoutGrid, LogIn, LogOut, Menu, Puzzle, ShieldCheck, Wrench } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export interface HeaderUserState {
  email: string;
  isAdmin: boolean;
}

const publicLinks = [
  { href: "/marketplace", label: "Dự án & Tool", icon: LayoutGrid },
  { href: "/tools", label: "Tiện ích 0đ", icon: ImageIcon },
  { href: "/skills", label: "Skill & Plugin", icon: Puzzle },
  { href: "/services", label: "Nhận làm Web", icon: Wrench },
] as const;

const adminLink = { href: "/admin", label: "Admin", icon: ShieldCheck } as const;

function NavigationLinks({
  isAdmin,
  pathname,
  onNavigate,
}: {
  isAdmin: boolean;
  pathname: string;
  onNavigate?: () => void;
}) {
  const links = isAdmin ? [...publicLinks, adminLink] : publicLinks;

  return links.map(({ href, label, icon: Icon }) => {
    const current = pathname === href || pathname.startsWith(`${href}/`);
    return (
      <Link
        key={href}
        href={href}
        onNavigate={onNavigate}
        aria-current={current ? "page" : undefined}
        className={cn(
          "flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold whitespace-nowrap transition-colors",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          current ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
      >
        <Icon className={cn("size-4", !onNavigate && href !== "/admin" && "hidden")} aria-hidden />
        {label}
      </Link>
    );
  });
}

type NavigationProps = Omit<Parameters<typeof NavigationLinks>[0], "pathname">;

function ActiveNavigationLinks(props: NavigationProps) {
  const pathname = usePathname();
  return <NavigationLinks {...props} pathname={pathname ?? ""} />;
}

function Navigation(props: NavigationProps) {
  return (
    <Suspense fallback={<NavigationLinks {...props} pathname="" />}>
      <ActiveNavigationLinks {...props} />
    </Suspense>
  );
}

export function SiteHeaderClient({ initialUser }: { initialUser: HeaderUserState | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const isAdmin = Boolean(initialUser?.isAdmin);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOutAction();
      setOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="Trang chủ TP91tool"
          className="flex min-h-11 shrink-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Image src="/brand/tp91-logo-light.svg" alt="" width={132} height={41} className="h-9 w-auto" />
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex">
          <Navigation isAdmin={isAdmin} />
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {initialUser ? (
            <div className="hidden items-center gap-2 lg:flex">
              <span className="max-w-28 truncate text-xs text-muted-foreground xl:max-w-40" title={initialUser.email}>
                {initialUser.email}
              </span>
              <Button type="button" variant="ghost" size="icon" className="size-11" onClick={handleSignOut} disabled={signingOut} aria-label="Đăng xuất">
                <LogOut className="size-4" />
              </Button>
            </div>
          ) : (
            <Button asChild variant="outline" size="sm" className="h-11 px-3">
              <Link href="/login">
                <LogIn className="hidden size-4 sm:block" aria-hidden />
                Đăng nhập
              </Link>
            </Button>
          )}

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="size-11 lg:hidden" aria-label="Mở menu điều hướng">
                <Menu className="size-5" aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[calc(100%_-_2.5rem)] max-w-[22rem] sm:max-w-[22rem] gap-3 overflow-y-auto">
              <SheetHeader className="border-b border-border pb-4">
                <SheetTitle className="text-left">Điều hướng</SheetTitle>
                <SheetDescription className="sr-only">Các mục trên TP91tool và thao tác tài khoản.</SheetDescription>
              </SheetHeader>

              <nav aria-label="Điều hướng mobile" className="grid gap-1 px-3">
                <Navigation isAdmin={isAdmin} onNavigate={() => setOpen(false)} />
              </nav>

              <div className="border-t border-border px-4 pt-4">
                {initialUser ? (
                  <div className="space-y-3">
                    <p className="break-all text-sm text-muted-foreground">{initialUser.email}</p>
                    <Button type="button" variant="outline" className="h-11 w-full" onClick={handleSignOut} disabled={signingOut}>
                      <LogOut className="size-4" aria-hidden />
                      Đăng xuất
                    </Button>
                  </div>
                ) : (
                  <Button asChild variant="outline" className="h-11 w-full">
                    <Link href="/login" onNavigate={() => setOpen(false)}>
                      <LogIn className="size-4" aria-hidden />
                      Đăng nhập / Đăng ký
                    </Link>
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
