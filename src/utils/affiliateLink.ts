export function validateAffiliateLink(value: string): string | null {
  const link = value.trim();
  if (!link || link.length > 2048 || /\s/.test(link)) return null;
  try {
    const url = new URL(link);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) return null;
    return link; // Preserve the affiliate's complete tracking URL.
  } catch {return null;}
}

export function validateShopeeProductLink(value: string): string | null {
  const link = validateAffiliateLink(value);
  if (!link) return null;

  const { protocol, host, pathname } = new URL(link);
  if (protocol !== "https:") return null;
  if (["s.shopee.com.br", "shope.ee", "shp.ee"].includes(host)) {
    return /^\/[a-z\d_-]+\/?$/i.test(pathname) ? link : null;
  }
  if (!["shopee.com.br", "www.shopee.com.br"].includes(host)) return null;
  return /^\/product\/\d+\/\d+\/?$/.test(pathname) || /^\/[^/]+-i\.\d+\.\d+\/?$/.test(pathname) ? link : null;
}
