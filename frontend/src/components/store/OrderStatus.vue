<template>
  <StoreLayout>
    <div class="section narrow">
      <div v-if="loading" class="empty-state"><div class="spinner" style="margin:0 auto"></div></div>

      <div v-else-if="!order" class="empty-state">
        <div class="empty-state-icon">◇</div>
        <p>Pedido no encontrado</p>
        <router-link to="/tienda" class="btn btn-primary mt-3">Ir al catálogo</router-link>
      </div>

      <div v-else>
        <div class="status-banner" :class="statusClass" role="status">
          <span class="status-icon" aria-hidden="true">{{ statusIcon }}</span>
          <div>
            <h1>{{ statusLabel }}</h1>
            <p>{{ formatDate(order.createdAt) }}</p>
          </div>
        </div>

        <div class="tac-card mb-3">
          <div class="tac-card-header"><h5>Ítems</h5></div>
          <div class="tac-card-body">
            <div v-for="(item, idx) in order.items" :key="idx" class="order-item-row">
              <span>{{ item.quantity }}× {{ item.productNameSnapshot }}<small v-for="(sel, sIdx) in item.selections" :key="sIdx" class="order-choice">{{ sel.quantity }}× {{ sel.label ? sel.label + ': ' : '' }}{{ sel.productNameSnapshot }}<template v-if="sel.sizeNameSnapshot"> — talle {{ sel.sizeNameSnapshot }}</template></small></span>
              <span>${{ formatMoney(item.unitPrice * item.quantity) }}</span>
            </div>
            <div class="order-item-row"><span>Subtotal</span><span>${{ formatMoney(order.subtotal) }}</span></div>
            <div class="order-item-row"><span>Envío</span><span>{{ order.shippingCost ? '$' + formatMoney(order.shippingCost) : order.storePickup ? 'Retiro en el local' : 'Gratis' }}</span></div>
            <div class="order-item-row order-total"><span>Total</span><span>${{ formatMoney(order.total) }}</span></div>
          </div>
        </div>

        <div class="tac-card">
          <div class="tac-card-header"><h5>{{ order.storePickup ? 'Retiro' : 'Envío' }}</h5></div>
          <div class="tac-card-body">
            <p v-if="order.shippingMethod"><strong>{{ order.shippingMethod }}</strong><template v-if="order.shippingDaysMin && order.shippingDaysMax"> · {{ order.shippingDaysMin }} a {{ order.shippingDaysMax }} días hábiles</template></p>
            <p v-if="order.storePickup" class="text-muted">Te avisamos cuando esté listo para retirar. Traé tu DNI.</p>
            <p v-else-if="order.shippingAgencyAddress" class="text-muted">Sucursal: {{ order.shippingAgencyAddress }}</p>
            <p>{{ order.customerName }}</p>
            <p v-if="!order.storePickup" class="text-muted">{{ order.shippingStreet }} {{ order.shippingNumber }}<template v-if="order.shippingFloor"> piso {{ order.shippingFloor }}</template><template v-if="order.shippingApartment"> depto {{ order.shippingApartment }}</template>, {{ order.shippingCity }}<template v-if="order.shippingProvinceName">, {{ order.shippingProvinceName }}</template> (CP {{ order.shippingPostalCode }})</p>
            <p class="text-muted">{{ order.customerEmail }} · {{ order.customerPhone }}</p>
          </div>
        </div>

        <div v-if="order.status === 'PENDING_PAYMENT'" class="pending-actions">
          <p class="text-muted">Si no terminaste de pagar, podés continuar. Si querés cambiar algo, modificá el pedido:
            se cancela este y volvés al carrito con tus productos.</p>
          <a v-if="order.paymentUrl" :href="order.paymentUrl" class="btn btn-primary w-100">Continuar con el pago</a>
          <button type="button" class="btn btn-secondary w-100 mt-2" :disabled="cancelling" @click="handleModify">
            <span v-if="cancelling" class="spinner spinner-sm" aria-hidden="true"></span>
            {{ cancelling ? 'Cancelando…' : 'Modificar pedido' }}
          </button>
          <span v-if="actionError" class="invalid-feedback d-block mt-2" role="alert">{{ actionError }}</span>
        </div>
        <router-link v-else-if="isClosedUnpaid && hasCart" to="/carrito" class="btn btn-primary w-100 mt-3">Volver al carrito</router-link>

        <router-link to="/tienda" class="btn btn-secondary w-100 mt-3">Volver a la tienda</router-link>
      </div>
    </div>
  </StoreLayout>
</template>

<script>
import StoreLayout from './StoreLayout.vue'
import { getOrderByAccessToken, syncOrderPayment, cancelOrder, clearPendingOrderToken } from '../../services/checkoutService'
import { getCart, clearCart } from '../../services/cartService'

const SYNC_ATTEMPTS = 6
const SYNC_INTERVAL_MS = 5000

const STATUS = {
  PENDING_PAYMENT: { label: 'Esperando confirmación de pago', icon: '⏳', cls: 'status-pending' },
  PAID:            { label: 'Pago confirmado', icon: '✓', cls: 'status-paid' },
  REJECTED:        { label: 'Pago rechazado', icon: '✕', cls: 'status-rejected' },
  CANCELLED:       { label: 'Pedido cancelado', icon: '✕', cls: 'status-rejected' },
  EXPIRED:         { label: 'Pedido expirado', icon: '⏱', cls: 'status-rejected' }
}

export default {
  name: 'OrderStatus',
  components: { StoreLayout },
  data() {
    return { order: null, loading: true, syncTimer: null, cancelling: false, actionError: '', hasCart: getCart().length > 0 }
  },
  computed: {
    statusLabel() { return STATUS[this.order?.status]?.label || this.order?.status },
    statusIcon() { return STATUS[this.order?.status]?.icon || '•' },
    statusClass() { return STATUS[this.order?.status]?.cls || '' },
    isClosedUnpaid() { return ['CANCELLED', 'EXPIRED', 'REJECTED'].includes(this.order?.status) }
  },
  async mounted() {
    try {
      const res = await getOrderByAccessToken(this.$route.params.accessToken)
      this.order = res.data
      this.afterStatusChange()
    } catch {
      this.order = null
    } finally {
      this.loading = false
    }
    this.syncPayment(SYNC_ATTEMPTS)
  },
  beforeUnmount() {
    clearTimeout(this.syncTimer)
  },
  methods: {
    // Pagado: se vacía el carrito. Cerrado sin pagar: el carrito queda para volver a intentar.
    afterStatusChange() {
      if (!this.order || this.order.status === 'PENDING_PAYMENT') return
      clearPendingOrderToken(this.order.accessToken)
      if (this.order.status === 'PAID') {
        clearCart()
        this.hasCart = false
      }
    },
    async handleModify() {
      this.actionError = ''
      this.cancelling = true
      try {
        const res = await cancelOrder(this.order.accessToken)
        this.order = res.data
        this.afterStatusChange()
        if (this.order.status !== 'PAID') this.$router.push('/carrito')
      } catch (e) {
        this.actionError = e.response?.data?.message || 'No se pudo modificar el pedido. Intentá de nuevo.'
      } finally {
        this.cancelling = false
      }
    },
    // Si el pedido todavía no figura pagado, le pide al backend que lo verifique con Mercado Pago
    // (por si el aviso de MP no llegó). Reintenta unas veces porque la aprobación puede demorar.
    async syncPayment(attemptsLeft) {
      if (!this.order || this.order.status === 'PAID' || attemptsLeft <= 0) return
      try {
        const res = await syncOrderPayment(this.order.accessToken)
        this.order = res.data
        this.afterStatusChange()
      } catch {
        // sin conexión o error: se muestra el estado que ya teníamos
      }
      if (this.order.status === 'PENDING_PAYMENT') {
        this.syncTimer = setTimeout(() => this.syncPayment(attemptsLeft - 1), SYNC_INTERVAL_MS)
      }
    },
    formatMoney(v) { return Number(v || 0).toLocaleString('es-AR') },
    formatDate(d) { return d ? new Date(d).toLocaleString('es-AR') : '' }
  }
}
</script>

<style scoped>
.order-choice { display: block; font-size: 0.78rem; color: var(--text-secondary); }
.narrow { max-width: 700px; }

.status-banner {
  display: flex; align-items: center; gap: 1rem; padding: 1.25rem 1.5rem;
  border-radius: var(--radius-lg); border: 1px solid var(--border); margin-bottom: 1.5rem;
}
.status-banner h1 { font-size: 1.3rem; margin-bottom: 0.15rem; }
.status-banner p { color: var(--text-muted); font-size: 0.85rem; }
.status-icon { font-size: 1.8rem; }
.status-pending { background: rgba(201,125,44,0.1); border-color: var(--amber); }
.status-paid { background: rgba(139,26,26,0.1); border-color: var(--crimson); }
.status-rejected { background: rgba(181,50,50,0.1); border-color: var(--red); }

.order-item-row { display: flex; justify-content: space-between; padding: 0.4rem 0; border-top: 1px solid var(--border); font-size: 0.92rem; gap: 1rem; }
.order-item-row:first-child { border-top: none; }
.order-total { font-family: var(--font-display); font-weight: 700; font-size: 1.1rem; border-top: 2px solid var(--border); }

@media (max-width: 480px) {
  .status-banner { padding: 1rem; gap: 0.75rem; }
  .status-icon { font-size: 1.4rem; }
}
.pending-actions { margin-top: 1rem; }
.pending-actions p { font-size: 0.88rem; margin-bottom: 0.75rem; }
</style>
