"use client";

import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { LogOut, User as UserIcon, ChevronDown, SwitchCamera, CheckCircle2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import type { User } from "@supabase/supabase-js";

export function UserMenu() {
  const router = useRouter();
  const supabase = createClient();
  const [user, setUser] = useState<User | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function getUser() {
      const { data } = await supabase.auth.getUser();
      setUser(data.user ?? null);
    }

    getUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [supabase]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    setIsOpen(false);
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const handleSwitchAccount = async () => {
    setIsOpen(false);
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: {
          prompt: "select_account",
        },
      },
    });
  };

  const userAvatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture;
  const userName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split("@")[0] || "User";
  const userEmail = user?.email || "Guest";

  return (
    <div className="relative" ref={menuRef}>
      {/* Logo / Avatar Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 p-1 rounded-full hover:bg-surface-2 transition-all focus:outline-none ring-offset-2 focus:ring-2 focus:ring-calories/30"
        title="Account & Log Info"
        aria-label="User Account Menu"
      >
        <div className="relative h-10 w-10 rounded-full overflow-hidden border border-border shadow-sm bg-surface flex items-center justify-center">
          {userAvatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={userAvatarUrl} alt={userName} className="h-full w-full object-cover" />
          ) : (
            <Image
              src="/logo.png"
              alt="AuraMeal Logo"
              width={40}
              height={40}
              className="h-full w-full object-cover"
            />
          )}
          {user && (
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
          )}
        </div>
        <ChevronDown size={14} className="text-text-tertiary transition-transform duration-200" style={{ transform: isOpen ? "rotate(180deg)" : "none" }} />
      </button>

      {/* Popover User Dropdown */}
      {isOpen && (
        <div className="absolute left-0 mt-2 w-72 rounded-2xl bg-surface border border-border/80 shadow-2xl p-4 z-[100] animate-in fade-in zoom-in-95 duration-150">
          {/* User Info Header */}
          <div className="flex items-center gap-3 pb-3 border-b border-border/50">
            <div className="h-11 w-11 rounded-full overflow-hidden border border-border bg-surface-2 flex items-center justify-center shrink-0">
              {userAvatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={userAvatarUrl} alt={userName} className="h-full w-full object-cover" />
              ) : (
                <UserIcon size={20} className="text-text-secondary" />
              )}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[14px] font-bold text-text-primary truncate">{userName}</span>
                {user && <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />}
              </div>
              <span className="text-[12px] text-text-secondary truncate">{userEmail}</span>
              <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 w-fit">
                {user ? "Signed In with Google" : "Guest Mode"}
              </span>
            </div>
          </div>

          {/* Action Items */}
          <div className="mt-3 flex flex-col gap-1">
            {user ? (
              <>
                <button
                  onClick={handleSwitchAccount}
                  className="flex items-center gap-2.5 w-full text-left px-3 py-2 rounded-xl text-[13px] font-medium text-text-primary hover:bg-surface-2 transition-colors"
                >
                  <SwitchCamera size={16} className="text-calories" />
                  <span>Switch Account</span>
                </button>
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-2.5 w-full text-left px-3 py-2 rounded-xl text-[13px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                >
                  <LogOut size={16} />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setIsOpen(false);
                  router.push("/login");
                }}
                className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-calories text-white text-[13px] font-semibold hover:opacity-90 transition-opacity"
              >
                <UserIcon size={16} />
                <span>Sign In / Sign Up</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
