import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Clina — AI Receptionist for Healthcare Clinics",
  description:
    "Never miss a patient call. Clina answers 24/7, schedules appointments, verifies insurance, and keeps your clinic running smoothly.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.className} antialiased`}>
      <body className="min-h-screen bg-surface-base text-text-primary">
        {children}
      </body>
    </html>
  );
}
