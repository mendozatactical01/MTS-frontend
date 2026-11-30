<template>
  <div class="slide-up">
    <div class="tac-card">
      <div class="tac-card-header">
        <h5>{{ editing ? `Editar usuario: ${editing.username}` : 'Nuevo usuario' }}</h5>
      </div>
      <div class="tac-card-body">
        <p class="text-muted small mb-3">
          <strong>ADMIN</strong> maneja todo el panel. <strong>USER</strong> es para proveedores: solo puede ver el stock, sin precios y sin modificar nada.
        </p>
        <form @submit.prevent="save" autocomplete="off">
          <div class="row g-2 align-items-end">
            <div class="col-md-4">
              <div class="form-group">
                <label for="user-username">Usuario *</label>
                <input id="user-username" ref="username" v-model.trim="form.username" class="form-control" maxlength="255"
                  autocomplete="off" placeholder="Nombre de usuario" required :disabled="busy" />
              </div>
            </div>
            <div class="col-md-4">
              <div class="form-group">
                <label for="user-password">{{ editing ? 'Contraseña nueva' : 'Contraseña *' }}</label>
                <input id="user-password" v-model="form.password" type="password" class="form-control"
                  autocomplete="new-password" :placeholder="editing ? 'Vacía: queda la actual' : 'Contraseña'"
                  :required="!editing" :disabled="busy" />
              </div>
            </div>
            <div class="col-md-3">
              <div class="form-group">
                <label for="user-role">Rol *</label>
                <select id="user-role" v-model="form.role" class="form-select" :disabled="busy || editing?.current">
                  <option value="USER">USER (solo ver stock)</option>
                  <option value="ADMIN">ADMIN (todo el panel)</option>
                </select>
              </div>
            </div>
          </div>
          <p v-if="editing?.current" class="text-muted small mb-0">
            Es tu cuenta: no podés cambiarle el rol. Si cambiás el nombre de usuario, vas a tener que volver a entrar.
          </p>
          <div class="user-form-actions">
            <button v-if="editing" type="button" class="btn btn-secondary" :disabled="busy" @click="resetForm">Cancelar</button>
            <button type="submit" class="btn btn-primary" :disabled="!form.username || (!editing && !form.password) || busy">
              <span v-if="busy" class="spinner spinner-sm"></span>
              <span v-else>{{ editing ? 'Guardar cambios' : '+ Crear usuario' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <div class="tac-card">
      <div class="tac-card-header">
        <h5>Usuarios</h5>
      </div>
      <div class="tac-card-body">
        <div v-if="loading" class="empty-state"><div class="spinner" style="margin:0 auto"></div></div>
        <p v-else-if="!users.length" class="text-muted">No hay usuarios para mostrar.</p>
        <ul v-else class="user-list">
          <li v-for="u in users" :key="u.id" class="user-item">
            <div class="user-info">
              <strong>{{ u.username }}</strong>
              <span class="badge" :class="u.role === 'ADMIN' ? 'badge-green' : 'badge-neutral'">{{ u.role }}</span>
              <span v-if="u.current" class="text-muted small">Tu cuenta</span>
            </div>
            <div class="user-actions">
              <button class="btn btn-sm btn-warning btn-icon" :disabled="busy" @click="edit(u)" :aria-label="`Editar usuario ${u.username}`">✎</button>
              <button v-if="!u.current" class="btn btn-sm btn-danger btn-icon" :disabled="busy" @click="remove(u)" :aria-label="`Eliminar usuario ${u.username}`">✕</button>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script>
import { confirmar } from '@/services/confirmDialog'
import { logout } from '../../services/authService'
import { getAllUsers, createUser, updateUser, deleteUser } from '../../services/userService'

const emptyForm = () => ({ username: '', password: '', role: 'USER' })

export default {
  name: 'Users',
  emits: ['toast'],
  data() {
    return { users: [], loading: true, busy: false, editing: null, form: emptyForm() }
  },
  async mounted() {
    try {
      await this.fetchUsers()
    } catch {
      this.$emit('toast', 'error', 'No se pudieron cargar los usuarios')
    } finally {
      this.loading = false
    }
  },
  methods: {
    async fetchUsers() { this.users = (await getAllUsers()).data },
    edit(u) {
      this.editing = u
      this.form = { username: u.username, password: '', role: u.role }
      window.scrollTo({ top: 0, behavior: 'smooth' })
      this.$nextTick(() => this.$refs.username?.focus({ preventScroll: true }))
    },
    resetForm() {
      this.editing = null
      this.form = emptyForm()
    },
    async save() {
      this.busy = true
      try {
        if (this.editing) {
          const { data } = await updateUser(this.editing.id, this.form)
          // La sesión va atada al nombre de usuario: si cambió el propio, hay que volver a entrar
          if (data.current && data.username !== this.editing.username) {
            logout()
            this.$router.push('/login')
            return
          }
          this.$emit('toast', 'success', 'Usuario actualizado')
        } else {
          await createUser(this.form)
          this.$emit('toast', 'success', 'Usuario creado')
        }
        this.resetForm()
        await this.fetchUsers()
      } catch (e) {
        this.$emit('toast', 'error', e.response?.data?.message || 'No se pudo guardar el usuario')
      } finally {
        this.busy = false
      }
    },
    async remove(u) {
      const ok = await confirmar({ title: 'Eliminar usuario', message: `"${u.username}" no va a poder entrar más al panel. ¿Eliminarlo?`, confirmText: 'Eliminar', danger: true })
      if (!ok) return
      this.busy = true
      try {
        await deleteUser(u.id)
        this.users = this.users.filter(x => x.id !== u.id)
        if (this.editing?.id === u.id) this.resetForm()
        this.$emit('toast', 'success', 'Usuario eliminado')
      } catch (e) {
        this.$emit('toast', 'error', e.response?.data?.message || 'No se pudo eliminar el usuario')
      } finally {
        this.busy = false
      }
    }
  }
}
</script>

<style scoped>
.tac-card + .tac-card { margin-top: 1.25rem; }
.user-form-actions { display: flex; justify-content: flex-end; gap: .5rem; margin-top: 1rem; }
.user-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: .5rem; }
.user-item {
  display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .6rem .75rem;
  border: 1px solid var(--border); background: var(--bg-surface);
}
.user-info { display: flex; align-items: center; flex-wrap: wrap; gap: .6rem; min-width: 0; overflow-wrap: anywhere; }
.user-actions { display: flex; gap: .35rem; flex-shrink: 0; }
</style>
