<template>
  <BaseLayout>
    <div class="fade-in home-grid">
      <NotesCalendar />

      <section class="pending-card" aria-label="Entregas pendientes">
        <div class="pending-card-header">
          <div class="d-flex align-items-center gap-2">
            <span class="pending-icon" aria-hidden="true">⏳</span>
            <span class="pending-title">Entregas Pendientes</span>
          </div>
          <div class="d-flex align-items-center gap-2">
            <span v-if="pendingSales.length > 0" class="pending-badge">{{ pendingSales.length }} venta(s) · {{ pendingItemsTotal }} ítem(s)</span>
            <router-link to="/admin/sales" class="pending-link">Ver en Ventas →</router-link>
          </div>
        </div>
        <p v-if="pendingError" class="pending-empty" role="alert">No se pudieron cargar las entregas.</p>
        <p v-else-if="loaded && pendingSales.length === 0" class="pending-empty">No hay entregas pendientes.</p>
        <div class="pending-list">
          <div v-for="sale in pendingSales" :key="sale.id" class="pending-row">
            <div class="pending-row-left">
              <span class="pending-customer">{{ sale.customerName }}</span>
              <span class="pending-date">{{ formatDate(sale.saleDate) }}</span>
            </div>
            <div class="pending-row-right">
              <span class="pending-items-count">{{ pendingCount(sale) }} ítem(s) pendiente(s)</span>
              <span class="pending-total">${{ formatMoney(sale.total) }}</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  </BaseLayout>
</template>

<script>
import BaseLayout from './BaseLayout.vue'
import NotesCalendar from './NotesCalendar.vue'
import { getPendingSales } from '../services/saleService'

export default {
  name: 'Home',
  components: { BaseLayout, NotesCalendar },
  data() {
    return {
      pendingSales: [],
      loaded: false,
      pendingError: false
    }
  },
  computed: {
    pendingItemsTotal() {
      return this.pendingSales.reduce((sum, s) => sum + s.items.filter(i => i.deliveryStatus === 'PENDIENTE').length, 0)
    }
  },
  mounted() {
    this.loadPendingSales()
  },
  methods: {
    async loadPendingSales() {
      try {
        const res = await getPendingSales()
        this.pendingSales = res.data || []
        this.loaded = true
      } catch {
        this.pendingError = true
      }
    },
    pendingCount(sale) {
      return sale.items?.filter(i => i.deliveryStatus === 'PENDIENTE').length || 0
    },
    formatDate(d) {
      if (!d) return '—'
      return new Date(d).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    },
    formatMoney(val) {
      return Number(val || 0).toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
    }
  }
}
</script>

<style scoped>
.home-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
}
@media (max-width: 1100px) {
  .home-grid { grid-template-columns: minmax(0, 1fr); }
}

/* Pending deliveries card */
.pending-card {
  background: var(--bg-card);
  border: 1px solid rgba(201, 125, 44, 0.4);
  border-radius: var(--radius-lg);
  overflow: hidden;
}
.pending-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.35rem 0.75rem;
  padding: 0.75rem 1.25rem;
  background: rgba(201, 125, 44, 0.08);
  border-bottom: 1px solid rgba(201, 125, 44, 0.2);
}
.pending-icon { font-size: 1rem; }
.pending-title {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 0.85rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--amber-light);
}
.pending-badge {
  font-family: var(--font-display);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-muted);
  letter-spacing: 0.04em;
}
.pending-link {
  font-family: var(--font-display);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: var(--amber-light);
  text-decoration: none;
  transition: color 0.15s;
}
.pending-link:hover { color: #fff; }
.pending-empty { padding: 1rem 1.25rem; font-size: 0.875rem; color: var(--text-muted); }
.pending-list { display: flex; flex-direction: column; }
.pending-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.25rem 0.75rem;
  padding: 0.65rem 1.25rem;
  border-bottom: 1px solid var(--border);
  transition: background 0.12s;
}
.pending-row:last-child { border-bottom: none; }
.pending-row:hover { background: var(--bg-hover); }
.pending-row-left { display: flex; align-items: center; gap: 0.75rem; }
.pending-customer { font-weight: 600; font-size: 0.875rem; color: var(--text-primary); }
.pending-date { font-size: 0.75rem; color: var(--text-muted); }
.pending-row-right { display: flex; align-items: center; gap: 1rem; }
.pending-items-count {
  font-family: var(--font-display);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--amber-light);
  letter-spacing: 0.03em;
}
.pending-total {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 0.9rem;
  color: var(--text-primary);
}
</style>
