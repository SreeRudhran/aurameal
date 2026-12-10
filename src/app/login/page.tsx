"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { createClient } from "@/utils/supabase/client";
import { ArrowRight, Sparkles, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    async function checkUser() {
      const { data } = await supabase.auth.getUser();
      if (data?.user) {
        setUserEmail(data.user.email ?? "Logged in");
      }
      setLoading(false);
    }
    checkUser();
  }, [supabase]);

  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-surface border border-border/80 p-8 rounded-3xl shadow-xl text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
        {/* App Logo & Header */}
        <div className="flex flex-col items-center">
          <div className="relative h-16 w-16 mb-4 rounded-full overflow-hidden border-2 border-calories/20 shadow-md">
            <Image
              src="/logo.png"
              alt="AuraMeal Logo"
              width={64}
              height={64}
              className="object-cover"
              priority
            />
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">Welcome to AuraMeal</h1>
          <p className="text-[13.5px] text-text-secondary mt-1.5 max-w-xs">
            Snap a photo of your meal & get instant AI nutrition insights.
          </p>
        </div>

        {/* Authentication Card Section */}
        {!loading && userEmail ? (
          <div className="space-y-4 pt-2">
            <div className="p-4 rounded-2xl bg-surface-2 border border-emerald-500/20 text-left flex items-center gap-3">
              <ShieldCheck className="text-emerald-500 shrink-0" size={24} />
              <div>
                <p className="text-[12px] font-semibold text-emerald-600">Currently Signed In</p>
                <p className="text-[13px] font-medium text-text-primary truncate">{userEmail}</p>
              </div>
            </div>
            <Link
              href="/"
              className="flex items-center justify-center gap-2 w-full py-3.5 px-4 bg-calories text-white rounded-xl font-semibold hover:opacity-90 transition-all shadow-sm text-sm"
            >
              <span>Go to Dashboard</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            <GoogleSignInButton />
            <div className="flex items-center justify-center gap-1.5 text-[11.5px] text-text-tertiary">
              <Sparkles size={13} className="text-calories" />
              <span>Multi-account Google Sign-In supported</span>
            </div>
          </div>
        )}

        <div className="pt-2 text-[11.5px] text-text-tertiary">
          By continuing, you agree to track your meals with AI accuracy.
        </div>
      </div>
    </div>
  );
}
