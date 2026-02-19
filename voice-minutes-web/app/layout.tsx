import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ボイスメモ議事録 | Voice Minutes",
  description:
    "マイクで録音するだけで、Web Speech API + Claude APIが自動で文字起こし・議事録を生成します。OpenAI APIキー不要。",
  openGraph: {
    title: "ボイスメモ議事録",
    description: "Web Speech API + Claude でマイク録音から議事録を自動生成",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-violet-50/20">
        {children}
      </body>
    </html>
  );
}
