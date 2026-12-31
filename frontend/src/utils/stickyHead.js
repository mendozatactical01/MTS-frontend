// Directiva para un .table-responsive: deja el encabezado de la tabla visible, debajo de la barra
// superior, mientras se baja por sus filas.
// Si la tabla entra a lo ancho alcanza con position: sticky (clase head-sticky). Si necesita scroll
// horizontal, el contenedor con overflow anula el sticky y el encabezado se mueve a mano.
function update(el) {
  const table = el.querySelector('table')
  const thead = table?.tHead
  if (!thead) return
  const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom || 0
  const fits = table.offsetWidth <= el.clientWidth
  el.style.setProperty('--head-top', `${top}px`)
  el.classList.toggle('head-sticky', fits)
  let offset = 0
  if (!fits) {
    const lastRow = table.tBodies[0]?.rows[table.tBodies[0].rows.length - 1]
    const max = table.offsetHeight - thead.offsetHeight - (lastRow?.offsetHeight || 0)
    offset = Math.max(0, Math.min(top - el.getBoundingClientRect().top, max))
  }
  thead.style.transform = offset ? `translateY(${offset}px)` : ''
}

export default {
  mounted(el) {
    const run = () => update(el)
    const observer = new ResizeObserver(run)
    observer.observe(el)
    observer.observe(el.querySelector('table'))
    window.addEventListener('scroll', run, { passive: true })
    el._stickyHead = { run, observer }
    run()
  },
  updated(el) { el._stickyHead.run() },
  unmounted(el) {
    window.removeEventListener('scroll', el._stickyHead.run)
    el._stickyHead.observer.disconnect()
  }
}
