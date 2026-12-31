const isMyMaps = (url) => /^(www\.)?google\.com$/.test(url.hostname) && url.pathname.startsWith('/maps/d/')

// Адмін може вставити весь код <iframe …> з Google My Maps або будь-яке посилання на свою карту
export function mapSrc(value) {
  const text = (value ?? '').trim()
  const src = (text.match(/<iframe[^>]*\ssrc\s*=\s*["']([^"']+)["']/i)?.[1] ?? text).replaceAll('&amp;', '&')
  if (!URL.canParse(src)) return src

  const url = new URL(src)
  if (!isMyMaps(url)) return src
  // Вбудувати можна лише /embed, а /u/0/ прив'язує посилання до акаунта того, хто копіював
  url.pathname = url.pathname.replace(/\/u\/\d+\//, '/').replace(/\/(viewer|edit)$/, '/embed')
  return url.href
}

// Посилання «відкрити окремо»: для My Maps це повна карта, а не вбудована
export function mapLink(src) {
  if (!URL.canParse(src)) return null

  const url = new URL(src)
  if (!isMyMaps(url)) return { href: src, isMyMaps: false }
  url.pathname = url.pathname.replace(/\/embed$/, '/viewer')
  url.searchParams.delete('ehbc') // колір шапки вбудованої карти
  return { href: url.href, isMyMaps: true }
}
