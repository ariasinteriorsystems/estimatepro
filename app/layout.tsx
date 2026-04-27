import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "EstimatePro — Estimates and proposals for contractors",
  description:
    "Build accurate construction estimates and beautiful client proposals in minutes.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className={`${inter.className} min-h-full bg-background antialiased`}>
        {children}
      </body>
    </html>
  );
}
