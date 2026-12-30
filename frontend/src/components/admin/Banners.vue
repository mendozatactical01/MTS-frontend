<template>
  <div class="slide-up">
    <div class="tac-card">
      <div class="tac-card-header">
        <h5>{{ editingId ? 'Editar cartel' : 'Nuevo cartel' }}</h5>
      </div>
      <div class="tac-card-body">
        <p class="text-muted small mb-3">
          Los carteles activos rotan en la portada de la tienda, arriba de los productos.
          Medida recomendada: <strong>1920 × 640 px</strong> (horizontal). Para celular podés subir una versión
          vertical aparte (<strong>1080 × 1350 px</strong>); si no, se usa la misma.
        </p>
        <form @submit.prevent="save" class="banner-form">
          <div class="banner-uploads">
            <div class="banner-upload">
              <span class="banner-upload-label">Imagen *</span>
              <img v-if="form.imageUrl" :src="form.imageUrl" alt="Vista previa del cartel" class="banner-preview" />
              <label class="btn btn-sm btn-secondary" :class="{ disabled: busy }">
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden :disabled="busy" @change="upload($event, 'imageUrl')" />
                <span v-if="uploading === 'imageUrl'" class="spinner spinner-sm"></span>
                <span v-else>{{ form.imageUrl ? 'Cambiar imagen' : 'Subir imagen' }}</span>
              </label>
            </div>
            <div class="banner-upload">
              <span class="banner-upload-label">Imagen para celular (opcional)</span>
              <img v-if="form.mobileImageUrl" :src="form.mobileImageUrl" alt="Vista previa para celular" class="banner-preview banner-preview-mobile" />
              <div class="banner-upload-actions">
                <label class="btn btn-sm btn-secondary" :class="{ disabled: busy }">
                  <input type="file" accept="image/jpeg,image/png,image/webp" hidden :disabled="busy" @change="upload($event, 'mobileImageUrl')" />
                  <span v-if="uploading === 'mobileImageUrl'" class="spinner spinner-sm"></span>
                  <span v-else>{{ form.mobileImageUrl ? 'Cambiar' : 'Subir' }}</span>
                </label>
                <button v-if="form.mobileImageUrl" type="button" class="btn btn-sm btn-danger" :disabled="busy"
                  @click="form.mobileImageUrl = ''">Quitar</button>
              </div>
            </div>
          </div>

          <div class="row g-2 align-items-end">
            <div class="col-md-5">
              <div class="form-group">
                <label for="banner-link">Link al tocarlo (opcional)</label>
                <input id="banner-link" v-model.trim="form.linkUrl" class="form-control" :disabled="busy"
                  placeholder="/tienda, /producto/gorra-tactica-4fK9aZ o https://..." />
              </div>
            </div>
            <div class="col-md-5">
              <div class="form-group">
                <label for="banner-alt">Descripción (opcional)</label>
                <input id="banner-alt" v-model.trim="form.altText" class="form-control" :disabled="busy"
                  placeholder="Ej: 20% off en borcegos" maxlength="200" />
              </div>
            </div>
            <div class="col-md-2">
              <div class="form-check" style="margin-bottom:.6rem">
                <input v-model="form.active" type="checkbox" id="banner-active" class="form-check-input" :disabled="busy" />
                <label for="banner-active" class="form-check-label">Activo</label>
              </div>
            </div>
          </div>

          <div class="banner-form-actions">
            <button v-if="editingId" type="button" class="btn btn-secondary" :disabled="busy" @click="resetForm">Cancelar</button>
            <button type="submit" class="btn btn-primary" :disabled="!form.imageUrl || busy">
              <span v-if="saving" class="spinner spinner-sm"></span>
              <span v-else>{{ editingId ? 'Guardar cambios' : '+ Agregar cartel' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <div class="tac-card">
      <div class="tac-card-header">
        <h5>Carteles cargados</h5>
      </div>
      <div class="tac-card-body">
        <div v-if="loading" class="empty-state"><div class="spinner" style="margin:0 auto"></div></div>
        <p v-else-if="!banners.length" class="text-muted">Todavía no hay carteles. Mientras no haya ninguno activo, la portada no muestra el carrusel.</p>
        <ul v-else class="banner-list">
          <li v-for="(b, idx) in banners" :key="b.id" class="banner-item" :class="{ inactive: !b.active }">
            <img :src="thumbUrl(b.imageUrl)" :alt="b.altText || `Cartel ${idx + 1}`" class="banner-thumb" />
            <div class="banner-info">
              <strong>{{ b.altText || `Cartel ${idx + 1}` }}</strong>
              <span class="text-muted small">{{ b.linkUrl || 'Sin link' }}{{ b.mobileImageUrl ? ' · con versión celular' : '' }}</span>
              <span class="badge" :class="b.active ? 'badge-green' : ''">{{ b.active ? 'Activo' : 'Oculto' }}</span>
            </div>
            <div class="banner-actions">
              <button class="btn btn-sm btn-secondary btn-icon" :disabled="busy || idx === 0" @click="move(b, -1)" :aria-label="`Subir cartel ${idx + 1}`">▲</button>
              <button class="btn btn-sm btn-secondary btn-icon" :disabled="busy || idx === banners.length - 1" @click="move(b, 1)" :aria-label="`Bajar cartel ${idx + 1}`">▼</button>
              <button class="btn btn-sm btn-warning btn-icon" :disabled="busy" @click="edit(b)" :aria-label="`Editar cartel ${idx + 1}`">✎</button>
              <button class="btn btn-sm btn-danger btn-icon" :disabled="busy" @click="remove(b)" :aria-label="`Eliminar cartel ${idx + 1}`">✕</button>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script>
import { confirmar } from '@/services/confirmDialog'
import { uploadImage } from '../../services/productService'
import { thumbUrl } from '../../utils/imageUrl'
import { getAllBanners, createBanner, updateBanner, moveBanner, deleteBanner } from '../../services/bannerService'

const emptyForm = () => ({ imageUrl: '', mobileImageUrl: '', linkUrl: '', altText: '', active: true })

export default {
  name: 'Banners',
  emits: ['toast', 'count'],
  data() {
    return { banners: [], loading: true, saving: false, working: false, uploading: null, editingId: null, form: emptyForm() }
  },
  computed: {
    busy() { return this.saving || this.working || !!this.uploading }
  },
  async mounted() {
    try {
      this.setList((await getAllBanners()).data)
    } catch {
      this.$emit('toast', 'error', 'No se pudieron cargar los carteles')
    } finally {
      this.loading = false
    }
  },
  methods: {
    thumbUrl,
    setList(list) {
      this.banners = list
      this.$emit('count', list.length)
    },
    async upload(event, field) {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file) return
      this.uploading = field
      try {
        this.form[field] = (await uploadImage(file, 'banners')).data.url
      } catch (e) {
        this.$emit('toast', 'error', (e.response?.status < 500 && e.response.data?.message) || 'No se pudo subir la imagen')
      } finally {
        this.uploading = null
      }
    },
    edit(b) {
      this.editingId = b.id
      this.form = { imageUrl: b.imageUrl, mobileImageUrl: b.mobileImageUrl || '', linkUrl: b.linkUrl || '', altText: b.altText || '', active: b.active }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    resetForm() {
      this.editingId = null
      this.form = emptyForm()
    },
    async save() {
      this.saving = true
      try {
        if (this.editingId) {
          const { data } = await updateBanner(this.editingId, this.form)
          this.setList(this.banners.map(b => (b.id === data.id ? data : b)))
          this.$emit('toast', 'success', 'Cartel actualizado')
        } else {
          const { data } = await createBanner(this.form)
          this.setList([...this.banners, data])
          this.$emit('toast', 'success', 'Cartel agregado')
        }
        this.resetForm()
      } catch (e) {
        this.$emit('toast', 'error', e.response?.data?.message || 'No se pudo guardar el cartel')
      } finally {
        this.saving = false
      }
    },
    async move(b, direction) {
      this.working = true
      try {
        this.setList((await moveBanner(b.id, direction)).data)
      } catch {
        this.$emit('toast', 'error', 'No se pudo mover el cartel')
      } finally {
        this.working = false
      }
    },
    async remove(b) {
      const ok = await confirmar({ title: 'Eliminar cartel', message: 'El cartel deja de verse en la tienda. ¿Eliminarlo?', confirmText: 'Eliminar', danger: true })
      if (!ok) return
      this.working = true
      try {
        await deleteBanner(b.id)
        this.setList(this.banners.filter(x => x.id !== b.id))
        if (this.editingId === b.id) this.resetForm()
        this.$emit('toast', 'success', 'Cartel eliminado')
      } catch {
        this.$emit('toast', 'error', 'No se pudo eliminar el cartel')
      } finally {
        this.working = false
      }
    }
  }
}
</script>

<style scoped>
.tac-card + .tac-card { margin-top: 1.25rem; }
.banner-uploads { display: grid; grid-template-columns: 2fr 1fr; gap: 1rem; margin-bottom: 1rem; }
.banner-upload { display: flex; flex-direction: column; align-items: flex-start; gap: .5rem; }
.banner-upload-label { font-size: .85rem; color: var(--text-secondary); }
.banner-upload-actions { display: flex; gap: .5rem; }
.banner-upload .btn input { display: none; }
.banner-upload .btn.disabled { opacity: .45; pointer-events: none; }
.banner-preview { width: 100%; aspect-ratio: 3 / 1; object-fit: cover; border: 1px solid var(--border); }
.banner-preview-mobile { width: auto; max-width: 100%; height: 160px; aspect-ratio: 4 / 5; }
.banner-form-actions { display: flex; justify-content: flex-end; gap: .5rem; margin-top: 1rem; }

.banner-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: .75rem; }
.banner-item {
  display: flex; align-items: center; gap: 1rem; padding: .6rem;
  border: 1px solid var(--border); background: var(--bg-surface);
}
.banner-item.inactive .banner-thumb { opacity: .4; }
.banner-thumb { width: 180px; aspect-ratio: 3 / 1; object-fit: cover; flex-shrink: 0; }
.banner-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: .2rem; align-items: flex-start; }
.banner-info .small { overflow-wrap: anywhere; }
.banner-actions { display: flex; gap: .35rem; flex-shrink: 0; }

@media (max-width: 760px) {
  .banner-uploads { grid-template-columns: 1fr; }
  .banner-item { flex-wrap: wrap; }
  .banner-thumb { width: 100%; }
}
</style>
