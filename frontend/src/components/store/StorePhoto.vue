<template>
  <img v-if="src && !failed" :src="thumb ? thumbUrl(src) : src" :alt="alt" @error="failed = true" />
  <div v-else class="photo-missing" :role="alt ? 'img' : null" :aria-label="alt || null" :aria-hidden="alt ? null : 'true'">MTS</div>
</template>

<script>
import { thumbUrl } from '../../utils/imageUrl'

// Foto de la tienda: si falta o no se puede cargar muestra "MTS" en lugar del ícono de imagen rota.
export default {
  name: 'StorePhoto',
  props: {
    src: { type: String, default: '' },
    alt: { type: String, default: '' },
    thumb: { type: Boolean, default: false }
  },
  data() {
    return { failed: false }
  },
  watch: {
    src() { this.failed = false }
  },
  methods: { thumbUrl }
}
</script>

<style scoped>
.photo-missing {
  width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
  background: var(--bg-input); color: var(--border); font-family: var(--font-display);
  font-weight: 800; font-size: 2.5rem; letter-spacing: 0.1em;
}
</style>
