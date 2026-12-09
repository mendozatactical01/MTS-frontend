import httpPublic from './httpPublic'
import { mockProducts, mockCombos, delay } from './mock/mockData'

// Etapa A: mientras /api/store/** no existe todavía en el backend, estas
// funciones devuelven fixtures con la misma forma que van a tener las
// respuestas reales. Cambiar a false reemplaza cada función por la llamada
// real a httpPublic (ya están escritas, comentadas abajo de cada mock).
const USE_MOCK = false

export function getPublishedProducts({ categoryId, search } = {}) {
  if (USE_MOCK) {
    return delay().then(() => {
      let items = mockProducts.filter(p => p.published)
      if (categoryId) items = items.filter(p => p.category?.id === categoryId)
      if (search) {
        const q = search.toLowerCase()
        items = items.filter(p => p.name.toLowerCase().includes(q))
      }
      return { data: items }
    })
  }
  return httpPublic.get('/api/store/products', { params: { categoryId, search } })
}

// slug: nombre + código cifrado que arma el backend (ej. gorra-tactica-4fK9aZ), no el id.
export function getPublishedProductBySlug(slug) {
  if (USE_MOCK) {
    return delay().then(() => {
      const product = mockProducts.find(p => (p.slug ?? String(p.id)) === slug && p.published)
      if (!product) return Promise.reject({ response: { status: 404 } })
      return { data: product }
    })
  }
  return httpPublic.get(`/api/store/products/${encodeURIComponent(slug)}`)
}

export function getPublishedCombos() {
  if (USE_MOCK) {
    return delay().then(() => ({ data: mockCombos.filter(c => c.published) }))
  }
  return httpPublic.get('/api/store/combos')
}

export function getPublishedComboBySlug(slug) {
  if (USE_MOCK) {
    return delay().then(() => {
      const combo = mockCombos.find(c => (c.slug ?? String(c.id)) === slug && c.published)
      if (!combo) return Promise.reject({ response: { status: 404 } })
      return { data: combo }
    })
  }
  return httpPublic.get(`/api/store/combos/${encodeURIComponent(slug)}`)
}

// ── Envíos con Correo Argentino ──

// [{ code: 'M', name: 'Mendoza' }, ...]
export function getProvinces() {
  return httpPublic.get('/api/store/shipping/provinces')
}

// items: los mismos del checkout (toCheckoutItems). Devuelve { options: [{ deliveryType: 'D'|'S',
//   productType: 'CP'|'EP', name, price, daysMin, daysMax }] }
export function quoteShipping({ postalCode, items }) {
  return httpPublic.post('/api/store/shipping/quote', { postalCode, items })
}

// Sucursales de retiro: [{ code, name, address, locality, postalCode }], las del CP del cliente primero.
export function getAgencies(provinceCode, postalCode) {
  return httpPublic.get('/api/store/shipping/agencies', { params: { provinceCode, postalCode } })
}

// Cajas para cotizar: [{ code, label, lengthCm, widthCm, heightCm, defaultWeightG }]
export function getPackageSizes() {
  return httpPublic.get('/api/store/shipping/package-sizes')
}

// Carteles activos del carrusel de la portada, ya ordenados por el backend.
export function getStoreBanners() {
  return httpPublic.get('/api/store/banners')
}

// Retiro en el local: { address: 'Las Heras 88, San Martín, Mendoza', hours: 'Lunes a viernes de 9 a 13' | null }
export function getPickupInfo() {
  return httpPublic.get('/api/store/shipping/pickup')
}
