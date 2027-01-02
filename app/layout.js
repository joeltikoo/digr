import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  metadataBase: new URL('https://digr.cc.cd'),
  title: "DIGR — find underground music you've never heard of",
  description: "Describe a vibe, drop some artists you like, and DIGR finds underground artists the algorithm never shows you.",
  openGraph: {
    title: "DIGR — find underground music you've never heard of",
    description: "Describe a vibe, drop some artists you like, and DIGR finds underground artists the algorithm never shows you.",
    url: '/',
    siteName: 'DIGR',
    type: 'website'
  },
  twitter: {
    card: 'summary_large_image',
    title: "DIGR — find underground music you've never heard of",
    description: "Describe a vibe, drop some artists you like, and DIGR finds underground artists the algorithm never shows you."
  }
}

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

