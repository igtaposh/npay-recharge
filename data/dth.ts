export function providerInitials(name: string) {
  const compact = name.replace(/[^A-Za-z0-9]/g, "");
  if (compact.length <= 3) return compact.toUpperCase();

  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
