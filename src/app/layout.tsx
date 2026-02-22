import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Dev Tool", description: "Developer utility" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body className="antialiased bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">{children}</body></html>);
}
