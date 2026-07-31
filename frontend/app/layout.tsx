import type { Metadata } from "next";
import "./globals.css";
import { Appbar } from "./components/Appbar";

export const metadata: Metadata = {
  title: "Nexus Exchange",
  description: "Spot trading terminal",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body suppressHydrationWarning className="min-h-screen bg-background text-foreground antialiased">
        <Appbar />
        {children}
      </body>
    </html>
  );
}
