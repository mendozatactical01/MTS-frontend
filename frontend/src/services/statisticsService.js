import axios from 'axios'
const API_URL = import.meta.env.VITE_API_URL + '/api/statistics'

export function getStatisticsToday() {
  return axios.get(`${API_URL}/today`)
}
export function getStatisticsMonth() {
  return axios.get(`${API_URL}/month`)
}
export function getStatisticsYear() {
  return axios.get(`${API_URL}/year`)
}
export function getStatisticsByRange(from, to) {
  return axios.get(`${API_URL}/range`, { params: { from, to } })
}
export function getStatisticsByMonth(year) {
  return axios.get(`${API_URL}/by-month`, { params: { year } })
}
export function getStatisticsByCategory() {
  return axios.get(`${API_URL}/by-category`)
}
// period: today | month | year | range (con from/to); categoryId y productId opcionales
export function getStatisticsBySize(period, { from, to, categoryId, productId } = {}) {
  return axios.get(`${API_URL}/by-size`, { params: { period, from, to, categoryId: categoryId || undefined, productId: productId || undefined } })
}
