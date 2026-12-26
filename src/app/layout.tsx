import type { Metadata } from "next";
import { Suspense } from "react";
import { UnimateShell } from "@/components/unimate-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "UniMate — Your first-year study companion",
    template: "%s | UniMate",
  },
  description:
    "A focused study space for first-year Computer Science students.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <Suspense fallback={<div className="page-loading">جارٍ تحميل المنصة…</div>}>
          <UnimateShell>{children}</UnimateShell>
        </Suspense>
      </body>
    </html>
  );
}
