import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL + '/api/banners'

export function getAllBanners() {
  return axios.get(API_URL)
}
export function createBanner(banner) {
  return axios.post(API_URL, banner)
}
export function updateBanner(id, banner) {
  return axios.put(`${API_URL}/${id}`, banner)
}
// direction: -1 sube, +1 baja. Devuelve la lista completa reordenada.
export function moveBanner(id, direction) {
  return axios.post(`${API_URL}/${id}/move`, null, { params: { direction } })
}
export function deleteBanner(id) {
  return axios.delete(`${API_URL}/${id}`)
}
