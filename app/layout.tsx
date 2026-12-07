import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Codyza Rescue Engine",
  description: "Discover quiet open-source projects worth learning from and contributing to.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
