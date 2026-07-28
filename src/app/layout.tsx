import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Orbit — Multi-Destination Travel Times",
  description:
    "Compare walking, driving, and cycling times from one place to many destinations on a free OpenStreetMap-based map. No API keys or credit cards required.",
  keywords: [
    "travel",
    "routing",
    "maps",
    "directions",
    "walking",
    "driving",
    "cycling",
    "OpenStreetMap",
  ],
  authors: [{ name: "Geva Or" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://github.com/GevaOr/orbit",
    siteName: "Orbit",
    title: "Orbit — Multi-Destination Travel Times",
    description:
      "Compare travel times from one place to many destinations using OpenStreetMap.",
  },
  twitter: {
    card: "summary",
    title: "Orbit — Multi-Destination Travel Times",
    description:
      "Compare travel times from one place to many destinations using OpenStreetMap.",
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
  manifest: "/site.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`min-h-screen antialiased ${inter.variable} font-sans`}>
        {children}
      </body>
    </html>
  );
}
