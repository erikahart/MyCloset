import type { Metadata, Viewport } from "next";
import "./globals.css";
import PWARegister from "@/components/PWARegister";

export const metadata: Metadata = {
  title: "My Closet — what to wear, and what to let go",
  description:
    "Photograph your wardrobe, get outfit ideas for the weather and the occasion, and resell or donate what you no longer wear.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "My Closet", statusBarStyle: "default" },
  icons: { icon: "/favicon.png", apple: "/icon-180.png" },
};

export const viewport: Viewport = {
  themeColor: "#241C26",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&family=Pixelify+Sans:wght@600&family=Pacifico&family=Barlow+Semi+Condensed:ital,wght@0,600;0,700;1,700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans">
        {children}
        <PWARegister />
      </body>
    </html>
  );
}
