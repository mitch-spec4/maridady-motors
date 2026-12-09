import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Manrope } from "next/font/google";
import { Suspense } from "react";
import { Header, HeaderFallback } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MotionProvider } from "@/components/ui/MotionProvider";
import { SearchProvider } from "@/components/search/SearchProvider";
import { SavedProvider } from "@/components/vehicles/SavedProvider";
import { EnquiryProvider } from "@/components/enquiry/EnquiryProvider";
import { EnquiryLauncher } from "@/components/enquiry/EnquiryLauncher";
import { ScrollProgress } from "@/components/ui/ScrollProgress";
import { FormsConfigProvider } from "@/components/forms/FormsConfig";
import { ContactProvider } from "@/components/site/ContactProvider";
import { LiveChat } from "@/components/site/LiveChat";
import { getContact } from "@/lib/content";
import { getDeliveryMode, isLaunched } from "@/lib/forms/config";
import { allowIndexing, business, siteUrl } from "@/lib/site";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

const launched = isLaunched();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: launched
    ? { default: "Maridady Motors — Premium Vehicles, Importation & Sale on Behalf", template: "%s | Maridady Motors" }
    : { default: "Maridady Motors — Premium Vehicles, Importation & Sale on Behalf | Concept", template: "%s | Maridady Motors (Concept)" },
  description: launched
    ? "Maridady Motors, Ridgeways, Nairobi: vehicles for sale, importation on behalf, sale on behalf and bank asset finance."
    : "An independent concept redesign for Maridady Motors, Ridgeways, Nairobi: vehicles for sale, importation on behalf, sale on behalf and bank asset finance guidance.",
  applicationName: launched ? "Maridady Motors" : "Maridady Motors Concept",
  alternates: { canonical: "./" },
  openGraph: {
    type: "website",
    locale: "en_KE",
    siteName: launched ? "Maridady Motors" : "Maridady Motors (Concept Redesign)",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "White Toyota Land Cruiser Prado with the Maridady mark" }],
  },
  twitter: { card: "summary_large_image", images: ["/og.jpg"] },
  // Unofficial concept: stays out of search engines until ALLOW_INDEXING=true.
  robots: allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
  ...(launched ? {} : { other: { "concept-notice": `Concept redesign prepared for ${business.legalName}.` } }),
};

export const viewport: Viewport = {
  themeColor: "#101010",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-KE" suppressHydrationWarning className={`light ${manrope.variable} ${instrument.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("theme")==="dark")document.documentElement.classList.remove("light")}catch(e){}` }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-ink text-white">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-white focus:px-4 focus:py-2 focus:text-ink"
        >
          Skip to content
        </a>
        <MotionProvider>
          <FormsConfigProvider mode={getDeliveryMode()}>
          <SiteContact>
          <SearchProvider>
          <SavedProvider>
          <EnquiryProvider>
          <ScrollProgress />
          <Suspense fallback={<HeaderFallback />}>
            <Header />
          </Suspense>
          <main id="main" className="flex-1 xl:pt-11">
            {children}
          </main>
          <Footer />
          <Suspense fallback={null}>
            <EnquiryLauncher />
          </Suspense>
          </EnquiryProvider>
          </SavedProvider>
          </SearchProvider>
          </SiteContact>
          </FormsConfigProvider>
        </MotionProvider>
        <LiveChat />
      </body>
    </html>
  );
}

/** Hands the contact details saved in Admin → Site content to the browser components (header, forms, WhatsApp buttons). */
async function SiteContact({ children }: { children: React.ReactNode }) {
  return <ContactProvider contact={await getContact()}>{children}</ContactProvider>;
}
