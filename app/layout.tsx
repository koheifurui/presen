import "./globals.css";
import type { ReactNode } from "react";

export const metadata = { title: "1分プレゼン筋トレ", description: "毎日1分、言葉にする力を鍛える" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
