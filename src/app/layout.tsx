import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import BottomTabBar from "@/components/nav/BottomTabBar";
import { I18nProvider } from "@/components/I18nProvider";
import { getLocale } from "@/i18n/getLocale";
import { getDictionary } from "@/i18n/getDictionary";
import { isRtl } from "@/i18n/config";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets content (and the tab bar) extend under the iPhone notch / home indicator; padding
  // uses env(safe-area-inset-*) so nothing important ends up underneath them.
  viewportFit: "cover",
  themeColor: "#0b0b0f",
  colorScheme: "dark",
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return {
    title: dict.nav.brand,
    description: dict.meta.description,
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
          <BottomTabBar />
        </I18nProvider>
      </body>
    </html>
  );
}
