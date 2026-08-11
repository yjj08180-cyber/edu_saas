function normalizeOrigin(value: string): string {
  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  return withProtocol.replace(/\/+$/, "");
}

export function getAuthRedirectOrigin(browserOrigin: string): string {
  return normalizeOrigin(browserOrigin);
}
