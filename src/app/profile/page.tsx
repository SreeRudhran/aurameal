"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LogOut, Moon, Sun, Ruler, ChevronRight, User, SwitchCamera,
  Download, Copy, Check, ExternalLink, FileSpreadsheet, Target, Sparkles, Shield
} from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { useMealStore } from "@/lib/meal-store";
import { useTheme } from "@/lib/theme-provider";

export default function ProfilePage() {
  const router = useRouter();
  const supabase = createClient();
  const [user, setUser] = useState<SupabaseUser | null>(null);

  const { heightCm, updateHeight, healthData, updateHealthData, meals, goals, targetWeight } = useMealStore();
  const { theme, toggleTheme } = useTheme();

  const [heightInput, setHeightInput] = useState(String(heightCm));
  const [editingHeight, setEditingHeight] = useState(false);
  const [heightSaved, setHeightSaved] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [syncingTest, setSyncingTest] = useState(false);

  useEffect(() => {
    setHeightInput(String(heightCm));
  }, [heightCm]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) =>
      setUser(session?.user ?? null)
    );
    return () => listener.subscription.unsubscribe();
  }, [supabase]);

  function saveHeight() {
    const h = parseInt(heightInput, 10);
    if (!h || h < 50 || h > 280) return;
    updateHeight(h);
    setEditingHeight(false);
    setHeightSaved(true);
    setTimeout(() => setHeightSaved(false), 2000);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  async function handleSwitchAccount() {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: {
          prompt: "select_account",
        },
      },
    });
  }

  function handleExportCSV() {
    if (meals.length === 0) {
      alert("No meals to export yet!");
      return;
    }
    const headers = ["ID", "Date", "Time", "Food", "Calories (kcal)", "Protein (g)", "Carbs (g)", "Fat (g)", "Fiber (g)", "Sugar (g)", "Notes"];
    const rows = meals.map((m) => [
      m.id,
      m.timestamp.split("T")[0],
      new Date(m.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      `"${(m.food || "").replace(/"/g, '""')}"`,
      m.calories,
      m.protein,
      m.carbs,
      m.fat,
      m.fiber || 0,
      m.sugar || 0,
      `"${(m.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `aurameal_meals_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function copyWebhookUrl() {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/api/health-sync`;
    navigator.clipboard.writeText(url);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  }

  function copyPayloadTemplate() {
    if (typeof window === "undefined") return;
    const payload = JSON.stringify({
      userEmail,
      activeCalories: 520,
      stepCount: 8400,
    }, null, 2);
    navigator.clipboard.writeText(payload);
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 2000);
  }

  const avatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture;
  const userName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split("@")[0] || "User";
  const userEmail = user?.email ?? "Guest User";

  return (
    <div className="space-y-6 pb-12">
      {/* ── Page Title ── */}
      <div className="pb-1">
        <p className="text-[12px] font-semibold text-text-secondary mb-0.5">Settings & Account</p>
        <h1 className="text-[24px] md:text-[28px] font-black text-text-primary tracking-tight">
          Profile & Preferences
        </h1>
      </div>

      {/* ── Responsive 2-Column Grid Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ── Left Column (Col 1-5): User Card, Preferences, Account & Sign Out ── */}
        <div className="lg:col-span-5 space-y-6">
          {/* User Profile Hero Card */}
          <div
            className="rounded-3xl p-5 border border-border/50 shadow-card relative overflow-hidden"
            style={{ background: "linear-gradient(135deg, var(--surface) 0%, var(--surface-2) 100%)" }}
          >
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-2xl overflow-hidden border-2 border-orange shrink-0 shadow-md bg-surface flex items-center justify-center">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt={userName} className="w-full h-full object-cover" />
                ) : (
                  <User size={28} className="text-orange" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[18px] font-black text-text-primary truncate">{userName}</p>
                <p className="text-[12.5px] text-text-secondary truncate mt-0.5">{userEmail}</p>
                <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/20">
                    <Shield size={10} /> {user ? "Google OAuth" : "Guest Mode"}
                  </span>
                  {user && (
                    <button
                      onClick={handleSwitchAccount}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold text-orange bg-orange/10 hover:bg-orange/20 border border-orange/20 transition-colors"
                    >
                      <SwitchCamera size={10} /> Switch Account
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Settings Card */}
          <div className="rounded-3xl bg-surface border border-border/50 shadow-card overflow-hidden">
            {/* Height setting */}
            <div className="px-5 py-4 border-b border-border/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl flex items-center justify-center bg-orange/15 text-orange">
                    <Ruler size={16} />
                  </div>
                  <div>
                    <p className="text-[14px] font-bold text-text-primary">Height Setting</p>
                    <p className="text-[11.5px] text-text-secondary">Used for accurate BMI calculations</p>
                  </div>
                </div>
                <button
                  onClick={() => setEditingHeight(!editingHeight)}
                  className="flex items-center gap-1 text-[13px] font-bold text-orange hover:underline"
                >
                  {editingHeight ? "Cancel" : `${heightCm} cm`}
                  {!editingHeight && <ChevronRight size={14} />}
                </button>
              </div>

              {editingHeight && (
                <div className="flex gap-2.5 mt-3.5">
                  <input
                    type="number"
                    value={heightInput}
                    onChange={(e) => setHeightInput(e.target.value)}
                    placeholder="e.g. 175"
                    className="flex-1 rounded-xl border border-border/70 bg-surface-2 px-3.5 py-2 text-[14px] font-bold text-text-primary focus:outline-none focus:border-orange/60"
                  />
                  <span className="flex items-center px-3 rounded-xl bg-surface-2 border border-border/70 text-[12.5px] text-text-secondary">
                    cm
                  </span>
                  <button
                    onClick={saveHeight}
                    className="px-4 py-2 rounded-xl text-white text-[13px] font-bold bg-orange hover:bg-orange-h active:scale-95 transition-all"
                  >
                    {heightSaved ? "Saved!" : "Save"}
                  </button>
                </div>
              )}
            </div>

            {/* Appearance Theme Switcher */}
            <div className="px-5 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl flex items-center justify-center bg-surface-2 text-text-secondary">
                    {theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
                  </div>
                  <div>
                    <p className="text-[14px] font-bold text-text-primary">Theme Appearance</p>
                    <p className="text-[11.5px] text-text-secondary capitalize">{theme} mode active</p>
                  </div>
                </div>
                <button
                  onClick={toggleTheme}
                  className={`toggle-switch ${theme === "dark" ? "on" : ""}`}
                  aria-label="Toggle theme appearance"
                />
              </div>
            </div>
          </div>

          {/* Account Summary Stats Card */}
          <div className="rounded-3xl bg-surface border border-border/50 shadow-card p-5 space-y-3">
            <p className="text-[13px] font-bold text-text-primary">Account Summary</p>
            <div className="space-y-2 text-[13px]">
              <div className="flex justify-between">
                <span className="text-text-secondary">Total Meals Logged</span>
                <span className="font-bold text-text-primary">{meals.length} meals</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Daily Calorie Target</span>
                <span className="font-bold text-text-primary">{goals.calories} kcal</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Daily Protein Target</span>
                <span className="font-bold text-text-primary">{goals.protein}g</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Goal Body Weight</span>
                <span className="font-bold text-text-primary">{targetWeight ? `${targetWeight} kg` : "Not set"}</span>
              </div>
            </div>
          </div>

          {/* Sign Out Button */}
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-[14px] text-danger bg-danger/10 border border-danger/20 hover:bg-danger/15 active:scale-95 transition-all"
          >
            <LogOut size={16} />
            <span>Sign Out of AuraMeal</span>
          </button>
        </div>

        {/* ── Right Column (Col 6-12): Goals Shortcut, Apple Health & Backups ── */}
        <div className="lg:col-span-7 space-y-6">
          {/* Target Goals Card */}
          <div
            onClick={() => router.push("/profile/goals")}
            className="rounded-3xl bg-surface border border-border/50 shadow-card p-5 hover:border-orange/50 hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-2xl bg-orange/15 text-orange flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Target size={22} />
                </div>
                <div>
                  <h3 className="text-[16px] font-black text-text-primary group-hover:text-orange transition-colors">
                    Daily Targets & Macro Splits
                  </h3>
                  <p className="text-[12px] text-text-secondary mt-0.5">
                    {goals.calories} kcal · {goals.protein}g Protein · {goals.carbs}g Carbs · {goals.fat}g Fat
                  </p>
                </div>
              </div>
              <ChevronRight size={18} className="text-text-tertiary group-hover:text-orange group-hover:translate-x-0.5 transition-all" />
            </div>
          </div>

          {/* Apple Health Sync Card */}
          <div className="rounded-3xl bg-surface border border-border/50 shadow-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-emerald-500/15 flex items-center justify-center text-emerald-500 text-xl shadow-xs">
                  🍏
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-text-primary">Apple Health Sync (iOS)</h3>
                  <p className="text-[11.5px] text-text-secondary">Background Shortcuts Automation</p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/20">
                Active Webhook
              </span>
            </div>

            {/* Live Metrics row */}
            <div className="p-3.5 rounded-2xl bg-surface-2 border border-border/40 space-y-2 text-[12.5px]">
              <div className="flex justify-between">
                <span className="text-text-tertiary">Active Calories Burned</span>
                <span className="font-bold text-text-primary">
                  {healthData?.activeCalories ? `${healthData.activeCalories} kcal` : "Waiting for sync"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-tertiary">Steps Today</span>
                <span className="font-bold text-text-primary">
                  {healthData?.stepCount ? `${healthData.stepCount.toLocaleString()} steps` : "Waiting for sync"}
                </span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-border/40">
                <span className="text-text-tertiary">Webhook Endpoint</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-orange">/api/health-sync</span>
                  <button
                    onClick={copyWebhookUrl}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-border text-[11px] font-semibold text-text-primary hover:bg-surface-2 transition-all active:scale-95"
                  >
                    {copiedWebhook ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
                    {copiedWebhook ? "Copied" : "Copy URL"}
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={copyPayloadTemplate}
                className="py-2.5 px-3 rounded-xl text-[12px] font-bold bg-surface-2 border border-border/50 text-text-primary flex items-center justify-center gap-1.5 hover:bg-surface-2/80 active:scale-95 transition-all"
              >
                {copiedPayload ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                {copiedPayload ? "Copied Payload!" : "Copy iOS JSON"}
              </button>

              <button
                disabled={syncingTest}
                onClick={async () => {
                  setSyncingTest(true);
                  try {
                    const res = await fetch("/api/health-sync", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        userEmail,
                        activeCalories: 540,
                        stepCount: 9100,
                      }),
                    });
                    const data = await res.json();
                    if (data.success) {
                      updateHealthData({
                        activeCalories: data.activeCalories,
                        stepCount: data.stepCount,
                        lastSyncedAt: data.lastSyncedAt,
                      });
                      alert("Apple Health test sync successful! 540 kcal & 9,100 steps recorded.");
                    }
                  } catch {
                    alert("Sync failed. Check connection.");
                  } finally {
                    setSyncingTest(false);
                  }
                }}
                className="py-2.5 px-3 rounded-xl text-emerald-500 font-bold text-[12px] bg-emerald-500/10 hover:bg-emerald-500/20 active:scale-95 transition-all border border-emerald-500/20 flex items-center justify-center gap-1.5"
              >
                <span>⚡ {syncingTest ? "Syncing..." : "Test Sync"}</span>
              </button>
            </div>

            {/* Instructions */}
            <div className="text-[12px] text-text-secondary space-y-1 pt-1 border-t border-border/30 leading-relaxed">
              <p className="font-bold text-text-primary">1-Time iOS Background Sync Setup:</p>
              <p>1. Open <strong className="text-text-primary">Shortcuts app</strong> on iPhone → tap <strong className="text-text-primary">Automation</strong>.</p>
              <p>2. Create <strong className="text-text-primary">Time of Day</strong> automation (e.g. 8:00 PM daily, Run Immediately).</p>
              <p>3. Add action: <strong className="text-text-primary">Get Contents of URL</strong> with POST method, URL from above, and JSON with your email, activeCalories, and stepCount.</p>
            </div>
          </div>

          {/* Data Export & Backup Card */}
          <div className="rounded-3xl bg-surface border border-border/50 shadow-card p-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-orange/15 text-orange flex items-center justify-center">
                <FileSpreadsheet size={20} />
              </div>
              <div>
                <h3 className="text-[15px] font-bold text-text-primary">Data Backup & Export</h3>
                <p className="text-[11.5px] text-text-secondary">Download full nutritional log for spreadsheet analysis</p>
              </div>
            </div>

            <button
              onClick={handleExportCSV}
              className="w-full py-3.5 rounded-2xl font-bold text-[13px] bg-surface-2 hover:bg-surface-2/80 text-text-primary border border-border/60 flex items-center justify-center gap-2 active:scale-95 transition-all shadow-xs"
            >
              <Download size={15} className="text-orange" />
              <span>Export {meals.length} Meals to CSV (.csv)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
