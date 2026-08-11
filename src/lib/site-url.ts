function normalizeOrigin(value: string): string {
  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  return withProtocol.replace(/\/+$/, "");
}

export function getSiteOrigin(fallbackOrigin: string): string {
  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredOrigin) return normalizeOrigin(configuredOrigin);

  const vercelOrigin = process.env.NEXT_PUBLIC_VERCEL_URL?.trim();
  if (vercelOrigin) return normalizeOrigin(vercelOrigin);

  return normalizeOrigin(fallbackOrigin);
}
