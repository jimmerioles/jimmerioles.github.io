export const SITE_ORIGIN = 'https://jimmerioles.com';

export function siteUrl(path = '/') {
  return new URL(path, SITE_ORIGIN).href;
}
