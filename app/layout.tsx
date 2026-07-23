import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Weather Guide — talk about a place",
  description:
    "An agentic app you talk to about a place: live weather, weather-aware activities, a themed background, and a Google Map of suggested spots.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen text-white antialiased">{children}</body>
    </html>
  );
}
