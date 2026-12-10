"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import {
  Home,
  Clock,
  Scale,
  User,
  Plus,
  Flame,
  Moon,
  Sun,
  LogOut,
  Sparkles,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useMealStore } from "@/lib/meal-store";
import { useTheme } from "@/lib/theme-provider";
import { createClient } from "@/utils/supabase/client";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: Home },
  { href: "/history", label: "Meal History", icon: Clock },
  { href: "/weight", label: "Goal Progress", icon: Scale },
  { href: "/profile", label: "Profile & Sync", icon: User },
] as const;

export function DesktopSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const { user, totals, goals, loggingStreak } = useMealStore();
  const { theme, toggleTheme } = useTheme();

  // Hide on login screen
  if (pathname === "/login") return null;

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const avatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture;
  const userName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split("@")[0] || "User";
  const userEmail = user?.email || "Signed in";
  const calPercent = Math.min(Math.round((totals.calories / (goals.calories || 1)) * 100), 100);

  return (
    <aside className="hidden md:flex flex-col w-64 lg:w-72 shrink-0 border-r border-border/60 bg-surface/90 backdrop-blur-xl h-screen sticky top-0 p-5 justify-between z-40 select-none">
      {/* ── Top Brand & Nav ── */}
      <div className="space-y-6">
        {/* Brand header */}
        <Link href="/" className="flex items-center gap-3 px-2 group">
          <div className="h-10 w-10 rounded-2xl overflow-hidden border border-orange/30 shadow-md relative bg-surface-2 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Image
              src="/logo.png"
              alt="AuraMeal Logo"
              width={40}
              height={40}
              className="object-cover"
              priority
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[17px] font-black text-text-primary tracking-tight">AuraMeal</span>
              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-full bg-orange/15 text-orange border border-orange/20">
                AI
              </span>
            </div>
            <p className="text-[11px] text-text-tertiary">Smart Calorie Tracker</p>
          </div>
        </Link>

        {/* Primary "+ Log Meal" Action Button */}
        <div className="px-1">
          <Link
            href="/log"
            className="w-full py-3 px-4 rounded-2xl font-bold text-[14px] text-white flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all group"
            style={{ background: "linear-gradient(135deg, var(--accent-orange), #C45F00)" }}
          >
            <Plus size={16} strokeWidth={3} className="group-hover:rotate-90 transition-transform duration-300" />
            <span>Log Meal</span>
          </Link>
        </div>

        {/* Navigation links */}
        <nav className="space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);

            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-[13.5px] font-semibold transition-all group",
                  active
                    ? "bg-orange/15 text-orange border border-orange/25 font-bold shadow-xs"
                    : "text-text-secondary hover:text-text-primary hover:bg-surface-2"
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    size={18}
                    strokeWidth={active ? 2.4 : 1.8}
                    className={cn(active ? "text-orange" : "text-text-tertiary group-hover:text-text-primary transition-colors")}
                  />
                  <span>{label}</span>
                </div>
                {active && <ChevronRight size={14} className="text-orange" />}
              </Link>
            );
          })}
        </nav>

        {/* Streak & Today Summary mini-widget */}
        <div className="rounded-2xl bg-surface-2/60 border border-border/50 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-text-secondary flex items-center gap-1">
              <Flame size={13} className="text-orange fill-orange" />
              {loggingStreak > 0 ? `${loggingStreak} Day Streak` : "Start Streak Today"}
            </span>
            <span className="text-orange font-bold">{calPercent}%</span>
          </div>

          <div className="h-1.5 w-full rounded-full bg-surface overflow-hidden">
            <div
              className="h-full rounded-full bg-orange transition-all duration-700"
              style={{ width: `${calPercent}%` }}
            />
          </div>

          <div className="flex justify-between text-[10.5px] text-text-tertiary">
            <span>{totals.calories} kcal consumed</span>
            <span>{Math.max(0, goals.calories - totals.calories)} left</span>
          </div>
        </div>
      </div>

      {/* ── Bottom User Profile & Theme Toggle ── */}
      <div className="space-y-3 pt-4 border-t border-border/50">
        <div className="flex items-center justify-between px-2">
          {/* User info */}
          <Link href="/profile" className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-80 transition-opacity">
            <div className="h-9 w-9 rounded-full overflow-hidden border border-border bg-surface shrink-0 flex items-center justify-center">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt={userName} className="h-full w-full object-cover" />
              ) : (
                <User size={18} className="text-text-tertiary" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-bold text-text-primary truncate">{userName}</p>
              <p className="text-[10.5px] text-text-tertiary truncate">{userEmail}</p>
            </div>
          </Link>

          {/* Theme switcher */}
          <button
            onClick={toggleTheme}
            className="h-8 w-8 flex items-center justify-center rounded-xl bg-surface-2 text-text-tertiary hover:text-text-primary transition-colors ml-1 shrink-0"
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            aria-label="Toggle Theme"
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>

        {/* Quick Sign Out */}
        <button
          onClick={handleSignOut}
          className="w-full py-2 px-3 rounded-xl text-[11.5px] font-semibold text-text-tertiary hover:text-danger hover:bg-danger/10 flex items-center justify-center gap-1.5 transition-colors"
        >
          <LogOut size={13} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
