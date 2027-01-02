<template>
  <section class="cal-card" aria-label="Calendario">
    <div class="cal-header">
      <h2 class="cal-title" aria-live="polite">{{ monthLabel }}</h2>
      <div class="cal-actions">
        <button class="btn btn-sm btn-secondary" aria-label="Mes anterior" @click="changeMonth(-1)">←</button>
        <button class="btn btn-sm btn-secondary" @click="goToday">Hoy</button>
        <button class="btn btn-sm btn-secondary" aria-label="Mes siguiente" @click="changeMonth(1)">→</button>
        <button class="btn btn-sm btn-primary" @click="openNew(todayIso)">+ Nota</button>
      </div>
    </div>

    <div v-if="loadError" class="cal-error" role="alert">
      No se pudieron cargar las notas.
      <button class="btn btn-sm btn-secondary" @click="load">Reintentar</button>
    </div>

    <div class="cal-weekdays" aria-hidden="true">
      <span v-for="d in ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']" :key="d">{{ d }}</span>
    </div>

    <div v-for="week in weeks" :key="week.days[0].iso" class="cal-week"
         :style="{ gridTemplateRows: `1.9rem repeat(${week.lanes}, 1.6rem) minmax(1.4rem, 1fr)` }">
      <button v-for="(day, i) in week.days" :key="day.iso" type="button" class="cal-day"
              :class="{ 'cal-day-out': !day.inMonth, 'cal-day-today': day.iso === todayIso }"
              :style="{ gridColumn: i + 1 }" :aria-label="`Agregar nota el ${day.label}`" @click="openNew(day.iso)">
        <span class="cal-day-number">{{ day.number }}</span>
      </button>
      <button v-for="bar in week.bars" :key="bar.note.id" type="button" class="cal-bar"
              :class="{ 'cal-bar-start': bar.starts, 'cal-bar-end': bar.ends }"
              :style="{ gridColumn: `${bar.col} / span ${bar.span}`, gridRow: bar.lane + 2 }"
              :title="describe(bar.note)" :aria-label="`Editar nota: ${describe(bar.note)}`" @click="openEdit(bar.note)">
        {{ bar.note.note }}
      </button>
    </div>

    <div v-if="modal.show" class="tac-modal-overlay" @click.self="closeModal">
      <div class="tac-modal cal-modal" role="dialog" aria-modal="true" aria-labelledby="note-modal-title">
        <form @submit.prevent="save">
          <div class="tac-modal-header">
            <h4 id="note-modal-title">{{ modal.id ? 'Editar nota' : 'Nueva nota' }}</h4>
            <button type="button" class="btn-close" aria-label="Cerrar" @click="closeModal">✕</button>
          </div>
          <div class="tac-modal-body cal-form">
            <div class="form-group">
              <label for="note-text">Nota</label>
              <input id="note-text" ref="noteInput" v-model="modal.note" class="form-control" maxlength="200"
                     placeholder="Ej: Empleado 1 vacaciones" autocomplete="off" required />
            </div>
            <div class="cal-form-dates">
              <div class="form-group">
                <label for="note-start">Desde</label>
                <input id="note-start" v-model="modal.startDate" type="date" class="form-control" required @change="onStartChange" />
              </div>
              <div class="form-group">
                <label for="note-end">Hasta</label>
                <input id="note-end" v-model="modal.endDate" type="date" class="form-control" :min="modal.startDate" required />
              </div>
            </div>
            <div v-if="modal.error" class="cal-form-error" role="alert">{{ modal.error }}</div>
          </div>
          <div class="tac-modal-footer">
            <button v-if="modal.id" type="button" class="btn btn-danger cal-delete" :disabled="modal.saving" @click="remove">Eliminar</button>
            <button type="button" class="btn btn-secondary" @click="closeModal">Cancelar</button>
            <button type="submit" class="btn btn-primary" :disabled="modal.saving">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>

<script>
import { getCalendarNotes, createCalendarNote, updateCalendarNote, deleteCalendarNote } from '../services/calendarNoteService'
import { confirmar } from '../services/confirmDialog'

// A mano y no con toISOString, que pasa a UTC y de noche daría el día siguiente
const toIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const shortDate = iso => iso.split('-').reverse().slice(0, 2).join('/')
const emptyModal = () => ({ show: false, id: null, note: '', startDate: '', endDate: '', error: '', saving: false })

export default {
  name: 'NotesCalendar',
  data() {
    const now = new Date()
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      todayIso: toIso(now),
      notes: [],
      loadError: false,
      modal: emptyModal()
    }
  },
  computed: {
    monthLabel() {
      return new Date(this.year, this.month, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
    },
    // Semanas completas (lunes a domingo) que cubren el mes
    days() {
      const offset = (new Date(this.year, this.month, 1).getDay() + 6) % 7
      const daysInMonth = new Date(this.year, this.month + 1, 0).getDate()
      const total = Math.ceil((offset + daysInMonth) / 7) * 7
      return Array.from({ length: total }, (_, i) => {
        const d = new Date(this.year, this.month, 1 - offset + i)
        return {
          iso: toIso(d),
          number: d.getDate(),
          inMonth: d.getMonth() === this.month,
          label: d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })
        }
      })
    },
    weeks() {
      const weeks = []
      for (let i = 0; i < this.days.length; i += 7) weeks.push(this.buildWeek(this.days.slice(i, i + 7)))
      return weeks
    }
  },
  mounted() {
    this.load()
    document.addEventListener('keydown', this.handleEsc)
  },
  unmounted() {
    document.removeEventListener('keydown', this.handleEsc)
  },
  methods: {
    // Ubica cada nota en el primer renglón libre de la semana, para que no se tapen
    buildWeek(days) {
      const first = days[0].iso
      const last = days[6].iso
      const laneEnds = []
      const bars = this.notes.filter(n => n.startDate <= last && n.endDate >= first).map(note => {
        const from = note.startDate < first ? 0 : days.findIndex(d => d.iso === note.startDate)
        const to = note.endDate > last ? 6 : days.findIndex(d => d.iso === note.endDate)
        let lane = laneEnds.findIndex(end => end < from)
        if (lane === -1) lane = laneEnds.length
        laneEnds[lane] = to
        return { note, lane, col: from + 1, span: to - from + 1, starts: note.startDate >= first, ends: note.endDate <= last }
      })
      return { days, bars, lanes: Math.max(laneEnds.length, 1) }
    },
    async load() {
      const from = this.days[0].iso
      const to = this.days[this.days.length - 1].iso
      try {
        const res = await getCalendarNotes(from, to)
        if (from !== this.days[0].iso) return // ya se cambió de mes
        this.notes = res.data || []
        this.loadError = false
      } catch {
        if (from === this.days[0].iso) this.loadError = true
      }
    },
    showMonth(date) {
      this.year = date.getFullYear()
      this.month = date.getMonth()
      this.notes = []
      this.load()
    },
    changeMonth(step) {
      this.showMonth(new Date(this.year, this.month + step, 1))
    },
    goToday() {
      const now = new Date()
      this.todayIso = toIso(now)
      this.showMonth(now)
    },
    describe(n) {
      const dates = n.startDate === n.endDate ? shortDate(n.startDate) : `${shortDate(n.startDate)} al ${shortDate(n.endDate)}`
      return `${n.note} (${dates})`
    },
    openNew(iso) {
      this.openModal({ startDate: iso, endDate: iso })
    },
    openEdit(note) {
      this.openModal(note)
    },
    openModal(data) {
      this.modal = { ...emptyModal(), ...data, show: true }
      this.$nextTick(() => this.$refs.noteInput?.focus())
    },
    closeModal() {
      this.modal = emptyModal()
    },
    handleEsc(e) {
      if (e.key === 'Escape' && this.modal.show) this.closeModal()
    },
    onStartChange() {
      if (this.modal.endDate < this.modal.startDate) this.modal.endDate = this.modal.startDate
    },
    async save() {
      const { id, note, startDate, endDate } = this.modal
      const data = { note, startDate, endDate }
      await this.submit(() => (id ? updateCalendarNote(id, data) : createCalendarNote(data)), 'No se pudo guardar la nota')
    },
    async remove() {
      const { id, note } = this.modal
      if (!(await confirmar({ title: 'Eliminar nota', message: note, confirmText: 'Eliminar', danger: true }))) return
      await this.submit(() => deleteCalendarNote(id), 'No se pudo eliminar la nota')
    },
    async submit(request, fallbackError) {
      if (this.modal.saving) return
      const modal = this.modal
      modal.saving = true
      modal.error = ''
      try {
        await request()
        if (this.modal === modal) this.closeModal()
        await this.load()
      } catch (e) {
        modal.error = (e.response?.status < 500 && e.response.data?.message) || fallbackError
        modal.saving = false
      }
    }
  }
}
</script>

<style scoped>
.cal-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
}
.cal-header {
  display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem;
  padding: 0.75rem 1rem;
}
.cal-title { font-size: 1.3rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; }
.cal-actions { display: flex; gap: 0.4rem; }
.cal-error {
  display: flex; align-items: center; gap: 0.75rem;
  padding: 0.6rem 1rem; font-size: 0.85rem; color: var(--amber-light);
}

.cal-weekdays { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); background: var(--bg-surface); }
.cal-weekdays span {
  padding: 0.35rem 0.5rem;
  font-family: var(--font-display); font-size: 0.75rem; font-weight: 700;
  letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-muted);
}

.cal-week {
  display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); row-gap: 2px;
  min-height: 5.6rem; border-top: 1px solid var(--border);
}
.cal-day {
  grid-row: 1 / -1;
  display: flex; align-items: flex-start;
  padding: 0.25rem 0.35rem;
  background: transparent; border: none; border-right: 1px solid var(--border);
  color: var(--text-primary); cursor: pointer;
}
.cal-day:nth-child(7) { border-right: none; }
.cal-day:hover { background: var(--bg-hover); }
.cal-day:focus-visible { outline-offset: -2px; }
.cal-day-out { color: var(--text-muted); background: var(--bg-surface); }
.cal-day-number {
  min-width: 1.5rem; height: 1.5rem; line-height: 1.5rem; text-align: center;
  font-family: var(--font-display); font-size: 0.95rem; font-weight: 600;
}
.cal-day-today .cal-day-number { background: var(--crimson-light); color: #fff; border-radius: 50%; }

.cal-bar {
  z-index: 1; min-width: 0; padding: 0 0.45rem;
  background: var(--crimson); border: none; color: #fff; cursor: pointer;
  font-family: var(--font-body); font-size: 0.8rem; font-weight: 600; text-align: left;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.cal-bar:hover { background: var(--crimson-light); }
.cal-bar-start { margin-left: 3px; border-top-left-radius: var(--radius-sm); border-bottom-left-radius: var(--radius-sm); }
.cal-bar-end { margin-right: 3px; border-top-right-radius: var(--radius-sm); border-bottom-right-radius: var(--radius-sm); }

.cal-modal { max-width: 440px; }
.cal-form { display: flex; flex-direction: column; gap: 1rem; }
.cal-form-dates { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
.cal-form-error { font-size: 0.85rem; color: var(--amber-light); }
.cal-delete { margin-right: auto; }

@media (max-width: 480px) {
  .cal-week { min-height: 4.6rem; }
  .cal-weekdays span { padding: 0.35rem 0.2rem; text-align: center; }
  .cal-day { padding: 0.2rem; }
  .cal-bar { padding: 0 0.25rem; font-size: 0.72rem; }
}
</style>
