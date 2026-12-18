import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource-variable/newsreader";
import "./globals.css";
import { Providers } from "@/components/providers";
import { defaultPeriod } from "@/lib/data";
import Shell from "@/components/shell";

export const metadata: Metadata = {
  title: "BHUVAN — India's Residential Property Intelligence Platform",
  description: "Official RBI HPI, NHB RESIDEX, BIS trends and supplementary rental data for India's residential property market, with transparent demonstration-data labels.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${GeistSans.variable} ${GeistMono.variable} font-sans`}>
        <Providers defaultPeriod={defaultPeriod}>
          <Shell>{children}</Shell>
        </Providers>
      </body>
    </html>
  );
}
