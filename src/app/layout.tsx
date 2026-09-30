import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { I18nProvider } from "@/components/I18nProvider";
import { getLocale } from "@/i18n/getLocale";
import { getDictionary } from "@/i18n/getDictionary";
import { isRtl } from "@/i18n/config";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Matches --bg in globals.css so the iOS status bar blends into the page in either theme.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf9fb" },
    { media: "(prefers-color-scheme: dark)", color: "#131319" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return {
    title: dict.nav.brand,
    description: dict.meta.description,
    // Opens full-screen (no Safari bars) when launched from the iPhone home screen.
    appleWebApp: {
      capable: true,
      title: dict.nav.brand,
      statusBarStyle: "default",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const dict = getDictionary(locale);

  return (
    <html
      lang={locale}
      dir={isRtl(locale) ? "rtl" : "ltr"}
      className="h-full antialiased"
      data-scroll-behavior="smooth"
    >
      <body className="min-h-full flex flex-col">
        <I18nProvider locale={locale} dict={dict}>
          <Navbar />
          <main className="page">{children}</main>
        </I18nProvider>
      </body>
    </html>
  );
}
