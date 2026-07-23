import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { logoutAction } from "@/actions/auth";
import { getLocale } from "@/i18n/getLocale";
import { getDictionary } from "@/i18n/getDictionary";
import LanguageSwitcher from "./LanguageSwitcher";
import MobileNavMenu from "./MobileNavMenu";

export default async function Navbar() {
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);
  const dict = getDictionary(locale);

  return (
    <nav className="navbar">
      <Link href="/" className="brand">
        {dict.nav.brand}
      </Link>
      <MobileNavMenu label={dict.nav.menu}>
        {user ? (
          <>
            <Link href="/workouts">{dict.nav.workouts}</Link>
            <Link href="/food">{dict.nav.food}</Link>
            <Link href="/coach">{dict.nav.coach}</Link>
            <Link href="/progress">{dict.nav.progress}</Link>
            <Link href="/profile">{dict.nav.profile}</Link>
            <form action={logoutAction}>
              <button type="submit">{dict.nav.logout}</button>
            </form>
            <LanguageSwitcher locale={locale} />
          </>
        ) : (
          <>
            <Link href="/workouts">{dict.nav.browseAsVisitor}</Link>
            <Link href="/login">{dict.nav.login}</Link>
            <Link href="/register" className="btn">
              {dict.nav.register}
            </Link>
            <LanguageSwitcher locale={locale} />
          </>
        )}
      </MobileNavMenu>
    </nav>
  );
}
