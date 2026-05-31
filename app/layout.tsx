import type { Metadata, Viewport } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { asnConfig } from "@/lib/asn-config";

export const metadata: Metadata = {
  title: `${asnConfig.asn} - ${asnConfig.brand}`,
  description: asnConfig.description,
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#0a0a0a",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" data-theme="dark">
      <body>
        <div className="flex flex-col lg:flex-row min-h-screen">
          <Sidebar />
          <main className="flex-1 px-6 py-10 md:px-12 md:py-14 max-w-5xl">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
