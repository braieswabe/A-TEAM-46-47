import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Status Sheets API Explorer | Conversion",
  description: "Interactive API reference and endpoint testing console for Conversion Status Sheets.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
