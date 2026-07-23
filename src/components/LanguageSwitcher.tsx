import { setLocaleAction } from "@/actions/locale";
import type { Locale } from "@/i18n/config";

export default function LanguageSwitcher({ locale }: { locale: Locale }) {
  return (
    <div className="lang-switcher">
      <form action={setLocaleAction}>
        <input type="hidden" name="locale" value="en" />
        <button type="submit" className={locale === "en" ? "active" : ""} aria-label="English" lang="en">
          EN
        </button>
      </form>
      <form action={setLocaleAction}>
        <input type="hidden" name="locale" value="ar" />
        <button type="submit" className={locale === "ar" ? "active" : ""} aria-label="العربية" lang="ar">
          عربي
        </button>
      </form>
    </div>
  );
}
