import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Horizon — Product intelligence, clearly sourced",
  description:
    "A focused workspace for understanding what public sources are saying about any product.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
