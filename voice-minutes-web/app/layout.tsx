import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ボイスメモ議事録 | Voice Minutes",
  description:
    "音声ファイルをアップロードするだけで、Whisper + Claude APIが自動で文字起こし・議事録を生成します。",
  openGraph: {
    title: "ボイスメモ議事録",
    description: "Whisper + Claude で音声から議事録を自動生成",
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
