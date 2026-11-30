import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import axios from 'axios'
import { logout } from './services/authService'
import './assets/main.css'

// Agrega el JWT a todas las requests automáticamente
axios.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Si el token expiró o es inválido, redirigir al login (un 401 del propio login es una clave incorrecta)
axios.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401 && !error.config?.url?.endsWith('/api/auth/login')) {
      logout()
      router.push('/login')
    }
    return Promise.reject(error)
  }
)

const app = createApp(App)
app.use(router)
app.mount('#app')
