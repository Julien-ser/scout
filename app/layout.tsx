import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

// Plex: a sans for reading, a mono for every number, so stats line up like a scouting sheet.
const sans = IBM_Plex_Sans({ variable: "--font-sans", subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"] });
const mono = IBM_Plex_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "Scout: find footballers who play like someone else",
  description:
    "Pick a player, get the closest playing styles from Euro 2024 and Copa América 2024. Or ask an AI scout whose every number is checked against the data.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
