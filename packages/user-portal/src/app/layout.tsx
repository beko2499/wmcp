import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ShaderProvider } from "@/components/ui/shader-context";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "whats-mcp — اربط واتساب بـ Claude عبر MCP",
  description:
    "حدّث Claude برسائلك على واتساب. بروتوكول MCP يربط ذكاءك الاصطناعي ببياناتك الحقيقية — آمن، خاص، فوري.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className={`${inter.variable} ${mono.variable}`}>
      <body className="bg-ink text-gray-200 min-h-screen font-sans antialiased">
        <ShaderProvider>{children}</ShaderProvider>
      </body>
    </html>
  );
}
