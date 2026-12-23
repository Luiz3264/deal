import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "deal",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="grid w-screen h-screen justify-center items-center">
        {children}
      </body>
    </html>
  );
}
