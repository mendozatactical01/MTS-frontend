import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL + '/api/calendar-notes'

// Fechas en formato YYYY-MM-DD, ambas incluidas
export function getCalendarNotes(from, to) {
  return axios.get(API_URL, { params: { from, to } })
}
export function createCalendarNote(note) {
  return axios.post(API_URL, note)
}
export function updateCalendarNote(id, note) {
  return axios.put(`${API_URL}/${id}`, note)
}
export function deleteCalendarNote(id) {
  return axios.delete(`${API_URL}/${id}`)
}
