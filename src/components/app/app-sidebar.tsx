"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calculator,
  Calendar,
  CalendarCheck,
  FileStack,
  FolderLock,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  X,
  Sparkles,
  Timer,
} from "lucide-react";
import { useState } from "react";
import { signOut } from "@/app/(auth)/actions";
import { Logo } from "@/components/shared/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { shortProfileLabel } from "@/lib/profile/profile";
import type { Profile, StudentProfile } from "@/lib/supabase/types";

const iconMap = {
  LayoutDashboard,
  Calendar,
  FolderLock,
  FileStack,
  CalendarCheck,
  Calculator,
  Timer,
};

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard" as const },
  { href: "/tasks", label: "Tasks", icon: "Calendar" as const },
  { href: "/vault", label: "Smart Vault", icon: "FolderLock" as const },
  { href: "/papers", label: "Previous Papers", icon: "FileStack" as const },
  { href: "/tools/attendance", label: "Attendance", icon: "CalendarCheck" as const },
  { href: "/tools/gpa", label: "GPA Calculator", icon: "Calculator" as const },
  { href: "/tools/pomodoro", label: "Pomodoro", icon: "Timer" as const },
];

export function AppSidebar({
  profile,
  userEmail,
  studentProfile,
}: {
  profile: Profile | null;
  userEmail: string;
  studentProfile?: StudentProfile | null;
}) {
  const profileLabel = studentProfile ? shortProfileLabel(studentProfile) : null;
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials =
    profile?.full_name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() ??
    userEmail.slice(0, 2).toUpperCase();

  const closeMobile = () => setMobileOpen(false);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center border-b border-border/50 px-6">
        <Link href="/dashboard" onClick={closeMobile}>
          <Logo />
        </Link>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        {navItems.map((item) => {
          const Icon = iconMap[item.icon];
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={closeMobile}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-gradient-to-r from-primary/10 to-primary/5 text-primary shadow-sm"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
              )}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary" />
              )}
              <Icon className={cn("h-4 w-4 transition-transform duration-200", isActive ? "scale-110" : "")} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border/50 p-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-accent/50">
              <Avatar className="h-8 w-8 ring-2 ring-primary/10">
                <AvatarImage src={profile?.avatar_url ?? undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">{initials}</AvatarFallback>
              </Avatar>
              <div className="flex-1 truncate">
                <p className="truncate text-sm font-medium">
                  {profile?.full_name ?? "Student"}
                </p>
                <p className="truncate text-xs text-muted-foreground">{userEmail}</p>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-xl border-border/50 shadow-lg">
            <DropdownMenuLabel className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              My Account
            </DropdownMenuLabel>
            {profileLabel && (
              <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground">
                <GraduationCap className="h-3.5 w-3.5 text-primary" />
                <span className="truncate">{profileLabel}</span>
              </div>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/profile" className="flex w-full items-center gap-2">
                <Pencil className="h-4 w-4" />
                {profileLabel ? "Edit my profile" : "Set up my profile"}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="focus:bg-destructive/10">
              <form action={signOut} className="w-full">
                <button type="submit" className="flex w-full items-center gap-2 text-destructive">
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </form>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );

  return (
    <>
      <div className="fixed left-0 top-0 z-40 hidden h-screen w-64 border-r border-border/50 frosted lg:block">
        {sidebar}
      </div>

      <div className="fixed left-0 right-0 top-0 z-50 flex h-16 items-center justify-between border-b border-border/50 frosted px-4 lg:hidden">
        <Link href="/dashboard">
          <Logo />
        </Link>
        <Button variant="ghost" size="icon" onClick={() => setMobileOpen(!mobileOpen)} className="rounded-xl">
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 top-16 z-40 frosted lg:hidden">{sidebar}</div>
      )}
    </>
  );
}
