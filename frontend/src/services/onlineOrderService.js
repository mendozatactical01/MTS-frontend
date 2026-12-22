import axios from 'axios'
import { mockOrders, delay } from './mock/mockData'

const API_URL = import.meta.env.VITE_API_URL + '/api/online-orders'
const USE_MOCK = false

export function getAllOrders() {
  if (USE_MOCK) return delay().then(() => ({ data: mockOrders }))
  return axios.get(API_URL)
}

// Una página de pedidos, del más nuevo al más viejo. page empieza en 0.
export function getOrdersPage(page = 0, size = 20) {
  return axios.get(`${API_URL}/page`, { params: { page, size } })
}

// Pedidos pagados que todavía no se abrieron en el panel (el aviso del menú).
export function getUnseenOrdersCount() {
  return axios.get(`${API_URL}/unseen-count`)
}

// Marca el pedido como visto. Devuelve el pedido actualizado.
export function markOrderSeen(id) {
  return axios.post(`${API_URL}/${id}/seen`)
}

// Avisa al menú que cambió la cantidad de pedidos sin abrir.
export const ORDERS_SEEN_EVENT = 'online-orders-seen'

export function getOrderById(id) {
  if (USE_MOCK) {
    return delay().then(() => {
      const order = mockOrders.find(o => o.id === Number(id))
      return order ? { data: order } : Promise.reject({ response: { status: 404 } })
    })
  }
  return axios.get(`${API_URL}/${id}`)
}

// Carga el envío del pedido pagado en MiCorreo (Correo Argentino). Devuelve el pedido actualizado.
export function importOrderToCorreo(id) {
  return axios.post(`${API_URL}/${id}/correo-import`)
}
