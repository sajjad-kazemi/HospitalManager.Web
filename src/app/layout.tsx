import type { Metadata, Viewport } from "next";
import { Providers } from "@/features/auth/providers";
import "@fontsource/vazirmatn/400.css";
import "@fontsource/vazirmatn/500.css";
import "@fontsource/vazirmatn/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ورود کارکنان | مدیریت بیمارستان", template: "%s | مدیریت بیمارستان" },
  description: "سامانه مدیریت پذیرش، انتقال و ترخیص بیماران",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#f4f8f7" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="fa" dir="rtl" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: `(() => {
      let theme;
      try { theme = localStorage.getItem("hospital.theme"); } catch {}
      document.documentElement.dataset.theme = theme === "dark" || theme === "light"
        ? theme : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    })()` }} /></head>
    <body><Providers>{children}</Providers></body></html>;
}
