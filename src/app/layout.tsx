import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: { default: "Binary", template: "%s · Binary" },
  description: "Proje yönetim uygulaması",
};

// Kök düzen: yazı tipleri, tema ve veri sağlayıcıları.
// suppressHydrationWarning: next-themes <html> etiketine tema sınıfını tarayıcıda ekler.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      {/* body'deki uyarı bastırma: bazı tarayıcı eklentileri body'ye özellik ekliyor */}
      <body className="min-h-full" suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
