<template>
  <div class="app-shell">
    <aside class="sidebar" :class="{ 'sidebar-open': sidebarOpen }">
      <div class="sidebar-brand">
        <div class="brand-logo-wrap">
          <img src="../assets/logo.jpeg" alt="Mendoza Tactical Store" class="brand-logo-img" />
        </div>
        <button class="btn-close-sidebar mobile-only" aria-label="Cerrar menú" @click="sidebarOpen = false">✕</button>
      </div>

      <nav class="sidebar-nav" aria-label="Navegación principal">
        <template v-if="isAdmin">
          <div class="nav-section-label">Sistema</div>
          <router-link to="/admin" class="nav-item" @click="sidebarOpen = false">
            <span class="nav-icon">⌂</span><span>Inicio</span>
          </router-link>
        </template>

        <div class="nav-section-label">Gestión</div>
        <router-link v-if="isAdmin" to="/admin/panel" class="nav-item" @click="sidebarOpen = false">
          <span class="nav-icon">◈</span><span>Administración</span>
        </router-link>
        <router-link to="/admin/stock" class="nav-item" @click="sidebarOpen = false">
          <span class="nav-icon">▦</span><span>Stock</span>
        </router-link>
        <template v-if="isAdmin">
        <router-link to="/admin/sales" class="nav-item" @click="sidebarOpen = false">
          <span class="nav-icon">◉</span><span>Ventas</span>
          <span v-if="pendingCount > 0" class="nav-pending-badge">{{ pendingCount }}</span>
        </router-link>

        <div class="nav-section-label">Tienda Online</div>
        <router-link to="/admin/combos" class="nav-item" @click="sidebarOpen = false">
          <span class="nav-icon">▣</span><span>Combos</span>
        </router-link>
        <router-link to="/admin/online-orders" class="nav-item" @click="sidebarOpen = false">
          <span class="nav-icon">⛁</span><span>Pedidos Online</span>
          <span v-if="unseenOrdersCount > 0" class="nav-pending-badge" :aria-label="`${unseenOrdersCount} pedido(s) nuevo(s)`">{{ unseenOrdersCount }}</span>
        </router-link>

        <div class="nav-section-label">Reportes</div>
        <router-link to="/admin/statistics" class="nav-item" @click="sidebarOpen = false">
          <span class="nav-icon">◎</span><span>Estadísticas</span>
        </router-link>
        </template>
      </nav>

      <div class="sidebar-store-link">
        <router-link to="/" class="nav-item" @click="sidebarOpen = false">
          <span class="nav-icon">⇪</span><span>Ver tienda online</span>
        </router-link>
      </div>

      <div class="sidebar-footer">
        <div class="sidebar-footer-text">
          <span>v1.0</span>
          <span class="separator">·</span>
          <span class="status-dot"></span>
          <span>Conectado</span>
        </div>
      </div>
    </aside>

    <div class="sidebar-overlay" v-if="sidebarOpen" @click="sidebarOpen = false"></div>

    <div class="main-wrap">
      <header class="topbar">
        <button class="btn btn-icon mobile-only" aria-label="Abrir menú" :aria-expanded="sidebarOpen" @click="sidebarOpen = true" style="color:var(--text-secondary)">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M2 4h14M2 9h14M2 14h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
        </button>
        <div class="topbar-title">{{ pageTitle }}</div>
        <div class="topbar-right">
          <router-link to="/" class="btn btn-sm btn-secondary btn-back-store" aria-label="Volver a la tienda">
            <span class="nav-icon" aria-hidden="true">⇪</span><span>Volver a la tienda</span>
          </router-link>
          <span class="topbar-time">{{ currentTime }}</span>
          <button class="btn btn-sm btn-danger" style="margin-left:1rem" @click="handleLogout">Salir</button>
        </div>
      </header>
      <main class="page-content">
        <slot />
      </main>
    </div>
  </div>
</template>

<script>
import { logout, isAdmin } from '../services/authService'
import { getPendingSales } from '../services/saleService'
import { getUnseenOrdersCount, ORDERS_SEEN_EVENT } from '../services/onlineOrderService'

export default {
  name: 'BaseLayout',
  data() { return { sidebarOpen: false, currentTime: '', pendingCount: 0, unseenOrdersCount: 0, isAdmin: isAdmin() } },
  computed: {
    pageTitle() {
      const t = {
        '/admin': 'Inicio',
        '/admin/panel': 'Administración',
        '/admin/stock': 'Stock',
        '/admin/sales': 'Ventas',
        '/admin/statistics': 'Estadísticas',
        '/admin/combos': 'Combos',
        '/admin/online-orders': 'Pedidos Online'
      }
      return t[this.$route?.path] || 'MTS'
    }
  },
  mounted() {
    this.updateTime()
    setInterval(this.updateTime, 60000)
    this.loadPendingCount()
    setInterval(this.loadPendingCount, 60000)
    window.addEventListener(ORDERS_SEEN_EVENT, this.loadUnseenOrdersCount)
    document.addEventListener('keydown', this.handleEsc)
  },
  unmounted() {
    window.removeEventListener(ORDERS_SEEN_EVENT, this.loadUnseenOrdersCount)
    document.removeEventListener('keydown', this.handleEsc)
  },
  methods: {
    handleEsc(e) {
      if (e.key === 'Escape' && this.sidebarOpen) this.sidebarOpen = false
    },
    async loadPendingCount() {
      if (!isAdmin()) return
      try {
        const res = await getPendingSales()
        this.pendingCount = (res.data || []).length
      } catch {}
      this.loadUnseenOrdersCount()
    },
    async loadUnseenOrdersCount() {
      if (!isAdmin()) return
      try {
        this.unseenOrdersCount = (await getUnseenOrdersCount()).data?.count || 0
      } catch {}
    },
    updateTime() {
      this.currentTime = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
    },
    handleLogout() {
      logout()
      this.$router.push('/login')
    }
  }
}
</script>

<style scoped>
.app-shell { display: flex; min-height: 100vh; }

.sidebar {
  width: var(--sidebar-width); background: var(--bg-surface);
  border-right: 1px solid var(--border); display: flex; flex-direction: column;
  position: fixed; top: 0; left: 0; bottom: 0; z-index: 200; transition: transform 0.25s ease;
}

.sidebar-brand {
  border-bottom: 1px solid var(--border);
  background: #0a0b0a;
  display: flex; align-items: center; justify-content: space-between;
  padding: 0.5rem 0.75rem;
}

.brand-logo-wrap { flex: 1; display: flex; justify-content: center; }

.brand-logo-img {
  width: 100%; max-width: 155px; height: auto; object-fit: contain;
  /* Invierte el logo blanco/rojo a rojo oscuro sobre fondo negro */
  filter: brightness(0.9) contrast(1.1);
  border-radius: 3px;
}

.btn-close-sidebar {
  background: transparent; border: none; color: var(--text-muted);
  font-size: 1.1rem; cursor: pointer; padding: 0.25rem; flex-shrink: 0; margin-left: 0.5rem;
}

.sidebar-nav { flex: 1; padding: 0.75rem 0; overflow-y: auto; }

.nav-section-label {
  font-family: var(--font-display); font-size: 0.63rem; font-weight: 700;
  letter-spacing: 0.12em; text-transform: uppercase; color: var(--text-muted);
  padding: 0.5rem 1rem 0.2rem; margin-top: 0.35rem;
}

.nav-item {
  display: flex; align-items: center; gap: 0.65rem; padding: 0.58rem 1rem;
  color: var(--text-secondary); text-decoration: none;
  font-family: var(--font-display); font-weight: 600; font-size: 0.86rem;
  letter-spacing: 0.04em; text-transform: uppercase;
  transition: var(--transition); border-left: 2px solid transparent;
}
.nav-item:hover { color: var(--text-primary); background: var(--bg-hover); border-left-color: var(--border); }
.nav-item.router-link-exact-active { color: var(--crimson-light); background: var(--crimson-glow); border-left-color: var(--crimson); }

.nav-icon { font-size: 1rem; width: 18px; text-align: center; flex-shrink: 0; }

.nav-pending-badge {
  margin-left: auto;
  background: rgba(201, 125, 44, 0.2);
  color: var(--amber-light);
  border: 1px solid rgba(201, 125, 44, 0.4);
  border-radius: 10px;
  font-family: var(--font-display);
  font-size: 0.68rem;
  font-weight: 700;
  padding: 0.1rem 0.45rem;
  letter-spacing: 0.04em;
}

.sidebar-store-link { border-top: 1px solid var(--border); padding: 0.5rem 0; }

.sidebar-footer { padding: 0.75rem 1rem; border-top: 1px solid var(--border); }
.sidebar-footer-text { font-size: 0.72rem; color: var(--text-muted); display: flex; align-items: center; gap: 0.35rem; }
.separator { opacity: 0.4; }
.status-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--crimson-light); animation: pulse 2s infinite; flex-shrink: 0; }

.main-wrap { margin-left: var(--sidebar-width); flex: 1; min-width: 0; display: flex; flex-direction: column; min-height: 100vh; }

.topbar {
  height: 52px; background: var(--bg-surface); border-bottom: 1px solid var(--border);
  display: flex; align-items: center; padding: 0 1.5rem; gap: 1rem;
  position: sticky; top: 0; z-index: 100;
}
.topbar-title { font-family: var(--font-display); font-weight: 700; font-size: 0.85rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--text-secondary); }
.topbar-right { margin-left: auto; display: flex; align-items: center; }
.topbar-time { font-family: var(--font-display); font-size: 0.88rem; font-weight: 600; color: var(--text-muted); margin-left: 1rem; }
.btn-back-store .nav-icon { font-size: 0.9rem; width: auto; }

.page-content { flex: 1; padding: 1.75rem; max-width: 1400px; width: 100%; }

.mobile-only { display: none; }
.sidebar-overlay { display: none; }

@media (max-width: 768px) {
  .mobile-only { display: flex; }
  .sidebar { transform: translateX(-100%); width: 260px; z-index: 300; }
  .sidebar.sidebar-open { transform: translateX(0); }
  .sidebar-overlay { display: block; position: fixed; inset: 0; background: rgba(0,0,0,0.6); z-index: 250; }
  .main-wrap { margin-left: 0; }
  .page-content { padding: 1rem; }
  .topbar { padding: 0 0.75rem; gap: 0.5rem; }
  .topbar-time { display: none; }
  .btn-back-store span:last-child { display: none; }
  .btn-back-store { padding: 0.35rem 0.5rem; }
}
</style>
