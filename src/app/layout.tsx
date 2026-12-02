import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist_Mono, Google_Sans_Flex } from "next/font/google";
import "./globals.css";

// The owner's specified interface typeface, self-hosted through next/font.
const googleSansFlex = Google_Sans_Flex({
  variable: "--font-google-sans-flex",
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
  adjustFontFallback: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "TalentOS",
    template: "%s · TalentOS",
  },
  description:
    "Find the right opportunity. Discover the right talent. A two-sided recruitment platform for candidates and employers.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${googleSansFlex.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
