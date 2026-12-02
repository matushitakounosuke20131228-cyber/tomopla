import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "トモプラ | みんなの予定を、もっと簡単に。",
  description: "友達、家族、仲間との予定調整をもっと簡単にするサービス。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
