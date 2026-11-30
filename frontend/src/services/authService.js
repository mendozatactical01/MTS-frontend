import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL + '/api/auth'

export function login(username, password) {
  return axios.post(`${API_URL}/login`, { username, password })
}

export function register(username, password, role = 'USER') {
  return axios.post(`${API_URL}/register`, { username, password, role })
}

export function saveSession({ token, role }) {
  localStorage.setItem('token', token)
  if (role) localStorage.setItem('role', role)
  else localStorage.removeItem('role')
}

export function getToken() {
  return localStorage.getItem('token')
}

export function logout() {
  localStorage.removeItem('token')
  localStorage.removeItem('role')
}

export function isAuthenticated() {
  return !!localStorage.getItem('token')
}

// Solo decide qué se muestra: los permisos reales los aplica el backend.
// Las sesiones de antes de este cambio no tienen rol guardado y se muestran como ADMIN.
export function isAdmin() {
  return (localStorage.getItem('role') || 'ADMIN') === 'ADMIN'
}
