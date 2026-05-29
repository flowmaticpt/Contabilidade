import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { DesktopSidebar } from "@/components/nav/desktop-sidebar";
import { MobileNav } from "@/components/nav/mobile-nav";
import { Toaster } from "sonner";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: "Flowmatica",
  description: "A tua contabilidade no telemóvel",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Flowmatica" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#2563eb",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt" className={geist.variable}>
      <head>
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body className="bg-zinc-50 font-sans antialiased">
        <div className="flex min-h-screen">
          {/* Desktop sidebar */}
          <DesktopSidebar />
          {/* Main content */}
          <main className="flex-1 min-w-0 pb-20 md:pb-0">
            {children}
          </main>
        </div>
        {/* Mobile bottom nav */}
        <MobileNav />
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
