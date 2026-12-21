import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const bricolageGrotesque = Bricolage_Grotesque({
  variable: "--font-bricolage",
  adjustFontFallback: false,
  subsets: ["latin"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  adjustFontFallback: false,
  subsets: ["latin"],
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  adjustFontFallback: false,
  subsets: ["latin"],
  display: "swap",
});

const SITE_URL = "https://www.maatramites.tech";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "Maatram Foundation Portal",
  title: {
    default: "Maatram Foundation Portal | Students, Alumni & Admin",
    template: "%s | Maatram Foundation Portal",
  },
  description:
    "Official Maatram Foundation Portal for scholars, alumni, volunteers, and administrators. Sign in to access academic tracking, events, mentorship, and scholarship management.",
  keywords: [
    "Maatram Foundation",
    "Maatram Foundation Portal",
    "maatramites",
    "Maatram scholarship",
    "Maatram students",
    "Maatram alumni",
    "Tamil Nadu higher education scholarship",
  ],
  authors: [{ name: "Maatram Foundation", url: SITE_URL }],
  creator: "Maatram Foundation",
  publisher: "Maatram Foundation",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "Maatram Foundation Portal",
    title: "Maatram Foundation Portal | Students, Alumni & Admin",
    description:
      "Official Maatram Foundation Portal for scholars, alumni, volunteers, and administrators.",
    images: [
      {
        url: "/title.png",
        alt: "Maatram Foundation Portal",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Maatram Foundation Portal",
    description:
      "Official Maatram Foundation Portal for scholars, alumni, volunteers, and administrators.",
    images: ["/title.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: "/title.png",
    apple: "/title.png",
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "EducationalOrganization",
      "@id": `${SITE_URL}/#organization`,
      name: "Maatram Foundation",
      url: SITE_URL,
      logo: `${SITE_URL}/title.png`,
      description:
        "Maatram Foundation supports deserving students with higher education scholarships, mentorship, and alumni networks across Tamil Nadu.",
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "Maatram Foundation Portal",
      publisher: { "@id": `${SITE_URL}/#organization` },
      inLanguage: "en-IN",
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bricolageGrotesque.variable} ${dmSans.variable} ${jetBrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-primary bg-white text-black">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        {children}
      </body>
    </html>
  );
}
