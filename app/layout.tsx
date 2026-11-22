import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Hanken_Grotesk } from "next/font/google";
import { PullToRefresh } from "@/components/pull-to-refresh";
import { getI18n } from "@/lib/i18n";
import "./globals.css";

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
});

// The document language follows the browser, read on every request like the pages below it.
export const instant = false;

export const metadata: Metadata = {
  title: "Flightlog",
  description: "Personal flight history",
  appleWebApp: { capable: true, title: "Flightlog", statusBarStyle: "black" },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0b",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale, t } = await getI18n();
  return (
    <html lang={locale} className={`${hanken.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <PullToRefresh label={t.refreshing} />
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
