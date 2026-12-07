import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Outfit } from "next/font/google";
import { Offline } from "@/components/offline";
import { PullToRefresh } from "@/components/pull-to-refresh";
import { getI18n } from "@/lib/i18n";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

// The document language follows the browser, read on every request like the pages below it.
export const instant = false;

export const metadata: Metadata = {
  title: "Flightlog",
  description: "Personal flight history",
  appleWebApp: { capable: true, title: "Flightlog", statusBarStyle: "default" },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#dfe6ea",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale, t } = await getI18n();
  return (
    <html lang={locale} className={`${outfit.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Offline locale={locale} label={t.offline} savedAtLabel={t.offlineSavedAt} pendingLabels={[t.offlinePendingOne, t.offlinePending]} />
        <PullToRefresh label={t.refreshing} />
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
