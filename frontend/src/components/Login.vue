<template>
  <div class="login-wrapper">
    <div class="login-card">
      <div class="login-brand">
        <img src="../assets/logo.jpeg" alt="Mendoza Tactical Store" class="login-logo" />
      </div>

      <form @submit.prevent="handleLogin" class="login-form">
        <div class="form-group">
          <label for="login-username">Usuario</label>
          <input
            id="login-username"
            v-model.trim="username"
            class="form-control"
            :class="{ 'is-invalid': error }"
            placeholder="Ingresá tu usuario"
            autocomplete="username"
            :aria-invalid="!!error"
            :aria-describedby="error ? 'login-error' : null"
            :disabled="loading"
          />
        </div>

        <div class="form-group">
          <label for="login-password">Contraseña</label>
          <input
            id="login-password"
            v-model="password"
            type="password"
            class="form-control"
            :class="{ 'is-invalid': error }"
            placeholder="Ingresá tu contraseña"
            autocomplete="current-password"
            :aria-invalid="!!error"
            :aria-describedby="error ? 'login-error' : null"
            :disabled="loading"
          />
          <span v-if="error" id="login-error" class="invalid-feedback d-block" role="alert">{{ error }}</span>
        </div>

        <button type="submit" class="btn btn-primary w-100 mt-2" :disabled="loading || !username || !password">
          <span v-if="loading" class="spinner spinner-sm"></span>
          <span v-else>Ingresar</span>
        </button>
      </form>

      <router-link to="/" class="back-to-store">← Volver a la tienda</router-link>
    </div>
  </div>
</template>

<script>
import { login, saveSession } from '../services/authService'

export default {
  name: 'Login',
  data() {
    return { username: '', password: '', loading: false, error: '' }
  },
  methods: {
    async handleLogin() {
      this.error = ''
      this.loading = true
      try {
        const res = await login(this.username, this.password)
        saveSession(res.data)
        this.$router.push(this.$route.query.redirect || '/admin')
      } catch (e) {
        const status = e.response?.status
        if (status === 401) this.error = 'Usuario o contraseña incorrectos'
        else if (status === 429) this.error = e.response.data?.message || 'Demasiados intentos fallidos. Probá de nuevo más tarde.'
        else this.error = 'Error al conectar con el servidor'
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style scoped>
.login-wrapper {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-base);
  padding: 1rem;
}

.login-card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg, 8px);
  padding: 2.5rem 2rem;
  width: 100%;
  max-width: 360px;
  box-shadow: var(--shadow-lg);
}

.login-brand {
  text-align: center;
  margin-bottom: 2rem;
}

.login-logo {
  width: 180px;
  max-width: 100%;
  height: auto;
  object-fit: contain;
}

.login-form .form-group {
  margin-bottom: 1rem;
}

.login-form label {
  display: block;
  font-family: var(--font-display);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-secondary);
  margin-bottom: 0.4rem;
}

.back-to-store {
  display: block;
  text-align: center;
  margin-top: 1.5rem;
  font-size: 0.85rem;
  color: var(--text-secondary);
  text-decoration: none;
}
.back-to-store:hover { color: var(--crimson-light); }

@media (max-width: 380px) {
  .login-card { padding: 2rem 1.25rem; }
}
</style>
