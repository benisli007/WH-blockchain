import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Evidence Court — Verify every claim",
  description: "An evidence-bound investigation workspace for Ethereum flows: open a case, watch the money move, challenge every claim, and get an independent verdict you can re-derive yourself.",
  openGraph: {
    title: "Evidence Court — Verify every claim",
    description: "Don't trust the answer. Verify it. Evidence-bound USDC flow investigations with independent recomputation and portable service receipts.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
