import type { Metadata } from "next";
import { IBM_Plex_Mono, Poppins, Public_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-poppins-src" });
const publicSans = Public_Sans({ subsets: ["latin"], variable: "--font-public-src" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono-src" });

export const metadata: Metadata = {
  title: "Anchorline Capital",
  description: "News-driven autonomous paper-trading pilot dashboard",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${poppins.variable} ${publicSans.variable} ${plexMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
