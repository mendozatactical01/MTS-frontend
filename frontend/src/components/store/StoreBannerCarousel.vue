<template>
  <section v-if="banners.length" class="carousel" :class="{ 'mobile-tall': anyMobile }" aria-roledescription="carrusel" aria-label="Anuncios"
    @mouseenter="paused = true" @mouseleave="paused = false"
    @focusin="paused = true" @focusout="paused = false"
    @touchstart.passive="onTouchStart" @touchend="onTouchEnd">
    <div class="carousel-track" :style="{ transform: `translateX(-${current * 100}%)` }">
      <div v-for="(b, idx) in banners" :key="b.id" class="carousel-slide"
        role="group" aria-roledescription="slide" :aria-label="`${idx + 1} de ${banners.length}`"
        :aria-hidden="idx !== current" :inert="idx !== current || null">
        <component :is="linkTag(b)" v-bind="linkAttrs(b)" class="carousel-link">
          <picture>
            <source v-if="b.mobileImageUrl" media="(max-width: 760px)" :srcset="b.mobileImageUrl" />
            <img :src="b.imageUrl" :alt="b.altText || ''" :class="{ 'has-mobile': b.mobileImageUrl }"
              :loading="idx === 0 ? 'eager' : 'lazy'" draggable="false" @error="drop(b)" />
          </picture>
        </component>
      </div>
    </div>

    <template v-if="banners.length > 1">
      <button type="button" class="carousel-arrow prev" aria-label="Cartel anterior" @click="go(current - 1)">‹</button>
      <button type="button" class="carousel-arrow next" aria-label="Cartel siguiente" @click="go(current + 1)">›</button>
      <div class="carousel-dots">
        <button v-for="(b, idx) in banners" :key="'dot-' + b.id" type="button" class="carousel-dot"
          :class="{ active: idx === current }" :aria-label="`Ver cartel ${idx + 1}`" :aria-current="idx === current"
          @click="go(idx)"></button>
      </div>
    </template>
  </section>
</template>

<script>
import { getStoreBanners } from '../../services/storeService'

const INTERVAL_MS = 6000

export default {
  name: 'StoreBannerCarousel',
  data() {
    return { banners: [], current: 0, paused: false, timer: null, touchX: null }
  },
  async mounted() {
    try {
      this.banners = (await getStoreBanners()).data
    } catch {
      this.banners = [] // sin carteles la portada sigue funcionando
    }
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (this.banners.length > 1 && !reduceMotion) {
      this.timer = setInterval(() => { if (!this.paused && !document.hidden) this.go(this.current + 1) }, INTERVAL_MS)
    }
  },
  computed: {
    // En celular todos los slides miden lo mismo: si alguno tiene versión vertical, todos van verticales.
    anyMobile() { return this.banners.some(b => b.mobileImageUrl) }
  },
  beforeUnmount() {
    clearInterval(this.timer)
  },
  methods: {
    go(idx) {
      const n = this.banners.length
      this.current = (idx + n) % n
    },
    // Un cartel cuya imagen no carga se saca, en vez de mostrar un hueco.
    drop(banner) {
      this.banners = this.banners.filter(b => b.id !== banner.id)
      this.current = 0
    },
    linkTag(b) {
      if (!b.linkUrl) return 'div'
      return b.linkUrl.startsWith('/') ? 'router-link' : 'a'
    },
    linkAttrs(b) {
      if (!b.linkUrl) return {}
      if (b.linkUrl.startsWith('/')) return { to: b.linkUrl }
      return { href: b.linkUrl, target: '_blank', rel: 'noopener' }
    },
    onTouchStart(e) {
      this.touchX = e.touches[0].clientX
    },
    onTouchEnd(e) {
      if (this.touchX === null) return
      const dx = e.changedTouches[0].clientX - this.touchX
      this.touchX = null
      if (Math.abs(dx) > 40) this.go(this.current + (dx < 0 ? 1 : -1))
    }
  }
}
</script>

<style scoped>
.carousel { position: relative; overflow: hidden; background: #050606; margin-bottom: 3rem; border: 1px solid var(--border); }
.carousel-track { display: flex; transition: transform 0.6s ease; }
.carousel-slide { flex: 0 0 100%; }
.carousel-link { display: block; }
.carousel-slide img { display: block; width: 100%; aspect-ratio: 3 / 1; object-fit: cover; user-select: none; }

.carousel-arrow {
  position: absolute; top: 50%; transform: translateY(-50%);
  width: 44px; height: 44px; border: none; border-radius: 50%;
  background: rgba(0, 0, 0, 0.55); color: #fff; font-size: 1.8rem; line-height: 1;
  display: flex; align-items: center; justify-content: center; cursor: pointer; transition: var(--transition);
}
.carousel-arrow:hover, .carousel-arrow:focus-visible { background: var(--crimson); }
.carousel-arrow.prev { left: 0.75rem; }
.carousel-arrow.next { right: 0.75rem; }

.carousel-dots { position: absolute; bottom: 0.75rem; left: 0; right: 0; display: flex; justify-content: center; gap: 0.5rem; }
/* Rayita de 4px con área táctil más grande (el padding no se pinta) */
.carousel-dot {
  width: 28px; height: 4px; padding: 10px 0; box-sizing: content-box; border: none; cursor: pointer;
  background-color: rgba(255, 255, 255, 0.45); background-clip: content-box; transition: var(--transition);
}
.carousel-dot.active { background-color: var(--crimson-light); }

@media (max-width: 760px) {
  .carousel { margin-bottom: 2rem; }
  /* Sin versión vertical el cartel se ve entero, en su formato horizontal */
  .mobile-tall .carousel-slide img { aspect-ratio: 4 / 5; object-fit: contain; }
  .mobile-tall .carousel-slide img.has-mobile { object-fit: cover; }
  .carousel-arrow { width: 36px; height: 36px; font-size: 1.5rem; }
}
@media (prefers-reduced-motion: reduce) {
  .carousel-track { transition: none; }
}
</style>
