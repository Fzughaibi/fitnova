import { getSessionUserId } from "@/lib/auth/session";
import { getLocale } from "@/i18n/getLocale";
import { getDictionary } from "@/i18n/getDictionary";
import BottomTabBarClient from "./BottomTabBarClient";

/** Floating iOS-style tab bar shown on phone-width screens for signed-in users. */
export default async function BottomTabBar() {
  const [userId, locale] = await Promise.all([getSessionUserId(), getLocale()]);
  if (!userId) return null;
  const dict = getDictionary(locale);
  return (
    <BottomTabBarClient
      labels={{
        home: dict.nav.home,
        food: dict.nav.food,
        workouts: dict.nav.workouts,
        coach: dict.nav.coach,
        progress: dict.nav.progress,
        aria: dict.nav.menu,
      }}
    />
  );
}
