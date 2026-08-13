import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import { PwaRegistrar } from "@/components/pwa-registrar";

const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", display: "swap" });

export const metadata: Metadata = {
  title: { default: "담임수첩", template: "%s · 담임수첩" },
  description: "학생 기록과 후속업무를 한곳에서 관리하는 교사용 업무 도구",
  applicationName: "담임수첩",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#101820",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={montserrat.variable} suppressHydrationWarning>
      <body>
        {children}
        <PwaRegistrar />
      </body>
    </html>
  );
}
