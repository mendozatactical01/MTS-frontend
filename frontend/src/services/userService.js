import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL + '/api/users'

export function getAllUsers() {
  return axios.get(API_URL)
}
export function createUser(user) {
  return axios.post(API_URL, user)
}
// Con la contraseña vacía se mantiene la actual
export function updateUser(id, user) {
  return axios.put(`${API_URL}/${id}`, user)
}
export function deleteUser(id) {
  return axios.delete(`${API_URL}/${id}`)
}
