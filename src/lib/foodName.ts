export function foodDisplayName(item: { name: string; nameAr?: string | null }, locale: string): string {
  return locale === "ar" && item.nameAr ? item.nameAr : item.name;
}
