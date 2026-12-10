"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Clock, Scale, User } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/",        label: "Home",    icon: Home  },
  { href: "/history", label: "History", icon: Clock },
  { href: "/weight",  label: "Weight",  icon: Scale },
  { href: "/profile", label: "Profile", icon: User  },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  // Hide nav on login page
  if (pathname === "/login") return null;

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-border/60 bg-surface-glass backdrop-blur-xl"
      style={{ boxShadow: "var(--shadow-nav)" }}
    >
      <div className="mx-auto flex max-w-md items-stretch px-2 pb-[env(safe-area-inset-bottom)]">
        {/* Left two tabs */}
        {TABS.slice(0, 2).map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-1 flex-col items-center justify-center gap-1 py-3"
            >
              <Icon
                size={22}
                strokeWidth={active ? 2.4 : 1.8}
                className={cn("transition-colors", active ? "text-orange" : "text-text-tertiary")}
              />
              <span
                className={cn(
                  "text-[10px] font-medium transition-colors",
                  active ? "text-orange" : "text-text-tertiary"
                )}
              >
                {label}
              </span>
            </Link>
          );
        })}

        {/* Center floating Log Meal button */}
        <div className="flex flex-col items-center justify-center px-3">
          <Link
            href="/log"
            className="flex h-14 w-14 -mt-5 items-center justify-center rounded-full shadow-lg active:scale-95 transition-all"
            style={{ backgroundColor: "var(--accent-orange)" }}
            aria-label="Log Meal"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 11l19-9-9 19-2-8-8-2z" />
            </svg>
          </Link>
          <span className="text-[10px] font-medium text-text-tertiary mt-1">Log</span>
        </div>

        {/* Right two tabs */}
        {TABS.slice(2).map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-1 flex-col items-center justify-center gap-1 py-3"
            >
              <Icon
                size={22}
                strokeWidth={active ? 2.4 : 1.8}
                className={cn("transition-colors", active ? "text-orange" : "text-text-tertiary")}
              />
              <span
                className={cn(
                  "text-[10px] font-medium transition-colors",
                  active ? "text-orange" : "text-text-tertiary"
                )}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
