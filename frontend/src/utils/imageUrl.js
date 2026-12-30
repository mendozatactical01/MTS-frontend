// Las fotos propias (/api/images/{id}) tienen una versión chica en /thumb; las externas se usan tal cual.
export function thumbUrl(url) {
  return url && url.startsWith('/api/images/') ? `${url}/thumb` : url
}
