import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { Cormorant_Garamond, Inter, Noto_Sans_Bengali, Noto_Serif_Bengali } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getMessages, LOCALE_COOKIE, parseLocale } from "@/lib/i18n/locale";
import "./globals.css";

const sans = Inter({ subsets: ["latin"], variable: "--font-inter" });
const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["600"], variable: "--font-cormorant" });
// Bangla files are fetched only when Bangla glyphs are on the page.
const sansBangla = Noto_Sans_Bengali({ subsets: ["bengali"], variable: "--font-bangla", preload: false });
const displayBangla = Noto_Serif_Bengali({ subsets: ["bengali"], variable: "--font-bangla-display", preload: false });
const fonts = [sans, display, sansBangla, displayBangla].map((font) => font.variable).join(" ");

export const metadata: Metadata = {
  title: {
    default: getMessages("en").shell.brand,
    template: `%s · ${getMessages("en").shell.brand}`,
  },
  description: getMessages("en").shell.about,
};

async function LocalizedDocument({ children }: Pick<LayoutProps<"/">, "children">) {
  const locale = parseLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const text = getMessages(locale).shell;
  return (
    <html lang={locale} className={`h-full antialiased ${fonts}`}>
      <body className="flex min-h-full flex-col">
        <a href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-sm focus:bg-surface focus:px-4 focus:py-2">
          {text.skip}
        </a>
        <SiteHeader locale={locale} />
        {children}
        <SiteFooter locale={locale} />
      </body>
    </html>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  // Cookie-localized document is request-time UI, not a shared cached document.
  // The boundary sits above cookies() and html so the first language is correct.
  return <Suspense><LocalizedDocument>{children}</LocalizedDocument></Suspense>;
}
