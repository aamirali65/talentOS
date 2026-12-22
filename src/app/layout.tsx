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
  // A plain string, not `{ template, default }`: every page already names the
  // product itself ("Dashboard — TalentOS"), and the template appended it a
  // second time, so a browser tab read "Dashboard — TalentOS · TalentOS".
  // Found by the 8.2 accessibility and metadata pass, not by a type check.
  title: "TalentOS",
  description:
    "Find the right opportunity. Discover the right talent. A two-sided recruitment platform for candidates and employers.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${googleSansFlex.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Without JavaScript the scroll reveals would stay hidden; the
            noscript style below forces them visible, matching reduced-motion. */}
        <noscript>
          <style>{`[data-aos="rise"]{opacity:1 !important;transform:none !important;transition:none !important}`}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
