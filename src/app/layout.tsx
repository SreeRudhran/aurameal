import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav } from "@/components/layout/bottom-nav";
import { DesktopSidebar } from "@/components/layout/desktop-sidebar";
import { MealStoreProvider } from "@/lib/meal-store";
import { ThemeProvider } from "@/lib/theme-provider";
import { PWARegistration } from "@/components/PWARegistration";

export const metadata: Metadata = {
  title: "AuraMeal — AI Calorie Tracker",
  description: "Snap a photo of your meal and get instant AI-powered nutrition insights. Track calories, macros, water and weight.",
  applicationName: "AuraMeal",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AuraMeal",
  },
  icons: {
    icon: "/logo.png",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FDF8F4" },
    { media: "(prefers-color-scheme: dark)", color: "#0D0D0D" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full bg-bg text-text-primary flex">
        <PWARegistration />
        <ThemeProvider>
          <MealStoreProvider>
            {/* Desktop Navigation Sidebar */}
            <DesktopSidebar />

            {/* Main Application Container */}
            <div className="flex-1 flex flex-col min-w-0 min-h-screen">
              <main className="flex-1 w-full max-w-md md:max-w-4xl lg:max-w-6xl xl:max-w-7xl mx-auto px-2 md:px-8 py-2 md:py-6 pb-28 md:pb-12">
                {children}
              </main>
            </div>

            {/* Mobile Bottom Navigation */}
            <BottomNav />
          </MealStoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
