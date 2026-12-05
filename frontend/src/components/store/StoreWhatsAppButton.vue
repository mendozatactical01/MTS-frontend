<template>
  <a
    class="wa-float"
    :href="href"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Escribinos por WhatsApp (se abre en otra pestaña)"
    title="Escribinos por WhatsApp"
  >
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M16.04 3C9.06 3 3.4 8.66 3.4 15.63c0 2.23.58 4.4 1.69 6.32L3.3 28.5l6.72-1.76a12.6 12.6 0 0 0 6.02 1.53h.01c6.97 0 12.64-5.66 12.64-12.63C28.69 8.66 23.02 3 16.04 3Zm0 23.13h-.01a10.5 10.5 0 0 1-5.35-1.46l-.38-.23-3.99 1.05 1.06-3.89-.25-.4a10.45 10.45 0 0 1-1.6-5.57c0-5.8 4.72-10.5 10.53-10.5 2.81 0 5.45 1.1 7.44 3.08a10.43 10.43 0 0 1 3.08 7.43c0 5.8-4.72 10.5-10.53 10.5Zm5.77-7.86c-.32-.16-1.87-.92-2.16-1.03-.29-.1-.5-.16-.71.16-.21.32-.82 1.03-1 1.24-.18.21-.37.24-.69.08-.32-.16-1.33-.49-2.54-1.57-.94-.84-1.57-1.87-1.75-2.19-.18-.32-.02-.49.14-.65.14-.14.32-.37.48-.55.16-.18.21-.32.32-.53.1-.21.05-.4-.03-.55-.08-.16-.71-1.71-.97-2.34-.26-.62-.52-.53-.71-.54h-.61c-.21 0-.55.08-.84.4-.29.32-1.1 1.08-1.1 2.62 0 1.55 1.13 3.04 1.29 3.25.16.21 2.22 3.39 5.38 4.75.75.32 1.34.52 1.8.66.75.24 1.44.2 1.98.12.6-.09 1.87-.76 2.13-1.5.26-.74.26-1.37.18-1.5-.08-.13-.29-.21-.61-.37Z"/>
    </svg>
  </a>
</template>

<script>
// Número de la tienda en formato internacional para wa.me: 54 + 9 (celular) + 263 4958353.
const WHATSAPP_NUMBER = '5492634958353'
const GREETING = 'Hola! Les escribo desde la tienda web.'

export default {
  name: 'StoreWhatsAppButton',
  computed: {
    href() {
      return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(GREETING)}`
    }
  }
}
</script>

<style scoped>
.wa-float {
  position: fixed;
  right: 1.25rem;
  bottom: calc(1.25rem + env(safe-area-inset-bottom, 0px));
  z-index: 150; /* sobre el header (100), debajo del menú lateral (200) y los modales */
  width: 58px;
  height: 58px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #25d366;
  color: #fff;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
  transition: transform 0.15s ease, background 0.15s ease;
}
.wa-float svg { width: 32px; height: 32px; }
.wa-float:hover { background: #1ebe5b; transform: scale(1.06); color: #fff; }
.wa-float:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }

@media (max-width: 576px) {
  .wa-float { width: 52px; height: 52px; right: 1rem; bottom: calc(1rem + env(safe-area-inset-bottom, 0px)); }
  .wa-float svg { width: 28px; height: 28px; }
}
@media (prefers-reduced-motion: reduce) {
  .wa-float { transition: none; }
  .wa-float:hover { transform: none; }
}
</style>
