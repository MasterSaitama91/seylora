import type { Metadata, Viewport } from "next";
import "./globals.css";
import { brand } from "@/config/brand";

export const metadata: Metadata = {
  metadataBase: new URL(brand.domain),
  title: { default: brand.name + " · " + brand.tagline, template: "%s · " + brand.name },
  description: "B2B sourcing platform connecting verified jewelry retailers with Sri Lankan sapphire and ruby suppliers. Standardized listings, retailer API, and safe reservations.",
  icons: { icon: "/favicon.ico", apple: "/apple-touch-icon.png" },
  openGraph: { siteName: brand.name, type: "website", images: ["/hero/home-sapphire.webp"] },
};

export const viewport: Viewport = { themeColor: "#060a13", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
