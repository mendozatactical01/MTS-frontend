<template>
  <BaseLayout>
    <div class="fade-in">
      <div class="page-header">
        <h2 class="page-title"><span class="page-title-icon">◈</span> Administración</h2>
        <div class="d-flex gap-2">
          <span class="badge badge-neutral">{{ categories.length }} categorías</span>
          <span class="badge badge-neutral">{{ products.length }} productos</span>
          <span class="badge badge-neutral">{{ sizes.length }} talles</span>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="isLoading" class="empty-state">
        <div class="spinner" style="margin: 0 auto 1rem;"></div>
        <p>Cargando datos...</p>
      </div>

      <div v-else>
        <!-- Tabs -->
        <div class="tac-tabs">
          <button class="tac-tab" :class="{ active: activeTab === 'categories' }" @click="switchTab('categories')">
            ◷ Categorías <span class="tab-count">{{ categories.length }}</span>
          </button>
          <button class="tac-tab" :class="{ active: activeTab === 'products' }" @click="switchTab('products')">
            ◈ Productos <span class="tab-count">{{ products.length }}</span>
          </button>
          <button class="tac-tab" :class="{ active: activeTab === 'sizes' }" @click="switchTab('sizes')">
            ◻ Talles <span class="tab-count">{{ sizes.length }}</span>
          </button>
          <button class="tac-tab" :class="{ active: activeTab === 'banners' }" @click="switchTab('banners')">
            ▣ Carteles <span v-if="bannerCount !== null" class="tab-count">{{ bannerCount }}</span>
          </button>
          <button class="tac-tab" :class="{ active: activeTab === 'users' }" @click="switchTab('users')">
            ✦ Usuarios
          </button>
        </div>

        <!-- ── CATEGORÍAS ────────────────────────────────── -->
        <div v-if="activeTab === 'categories'" class="slide-up">
          <div class="tac-card">
            <div class="tac-card-header">
              <h5>Categorías de Productos</h5>
            </div>
            <div class="tac-card-body">
              <p class="text-muted small mb-3">
                Cada categoría elige qué <strong>lista de talles</strong> usa (las listas se arman en la pestaña Talles),
                o <strong>Sin talle</strong> si sus productos no tienen talle. La <strong>sección</strong> es opcional y solo agrupa el menú de la tienda.
              </p>

              <!-- Add form -->
              <form @submit.prevent="handleAddCategory" class="section-form d-flex gap-2 align-items-end flex-wrap mb-2">
                <div class="form-group flex-1">
                  <label for="new-category-name">Nueva categoría</label>
                  <input id="new-category-name" v-model.trim="forms.category.name" class="form-control"
                    :class="{ 'is-invalid': errors.categoryName }"
                    :aria-describedby="errors.categoryName ? 'new-category-error' : null"
                    placeholder="Ej: Remeras, Anzuelos, Reels..." required :disabled="isProcessing" />
                  <span v-if="errors.categoryName" id="new-category-error" class="invalid-feedback">{{ errors.categoryName }}</span>
                </div>
                <div class="form-group">
                  <label for="new-category-type">Talles</label>
                  <select id="new-category-type" v-model.number="forms.category.sizeTypeId" class="form-select" :disabled="isProcessing">
                    <option value="">Sin talle</option>
                    <option v-for="t in sizeTypes" :key="t.id" :value="t.id">{{ t.name }}</option>
                  </select>
                </div>
                <div class="form-group">
                  <label for="new-category-package">Caja de envío</label>
                  <select id="new-category-package" v-model="forms.category.packageSize" class="form-select" :disabled="isProcessing">
                    <option value="">{{ defaultPackageLabel }}</option>
                    <option v-for="p in packageSizes" :key="p.code" :value="p.code">{{ packageLabel(p) }}</option>
                  </select>
                </div>
                <div class="form-group">
                  <label for="new-category-section">Sección en la tienda</label>
                  <input id="new-category-section" v-model.trim="forms.category.section" list="category-sections" class="form-control"
                    placeholder="Ej: Pesca (opcional)" :disabled="isProcessing" />
                </div>
                <button type="submit" class="btn btn-primary" :disabled="!forms.category.name || isProcessing">
                  <span v-if="isProcessing" class="spinner spinner-sm"></span>
                  <span v-else>+ Agregar</span>
                </button>
              </form>
              <p class="size-preview mb-3">
                <template v-if="forms.category.sizeTypeId">Al cargar stock o vender va a ofrecer: <strong>{{ sizePreview(forms.category.sizeTypeId) }}</strong></template>
                <template v-else>Sus productos se cargan y venden sin talle.</template>
              </p>
              <datalist id="category-sections">
                <option v-for="s in sections" :key="s" :value="s" />
              </datalist>

              <!-- List -->
              <div v-if="categories.length === 0" class="empty-state">
                <div class="empty-state-icon">◷</div>
                <p>Sin categorías registradas</p>
              </div>

              <div v-for="group in categoriesBySection" :key="group.key" class="mb-3">
                <div class="section-form-label mb-2">{{ group.name }}</div>
                <div class="tac-card" style="border-color: var(--border)">
                  <div v-for="cat in group.categories" :key="cat.id" class="list-item">
                    <template v-if="editingId !== cat.id || editingType !== 'category'">
                      <div class="flex-1">
                        <div class="d-flex align-items-center gap-2 flex-wrap">
                          <span class="list-item-name">{{ cat.name }}</span>
                          <span class="chip">{{ cat.sizeType ? cat.sizeType.name : 'Sin talle' }}</span>
                          <span class="chip" title="Caja con la que se cotiza el envío">📦 {{ packageName(cat.packageSize) }}</span>
                        </div>
                        <div v-if="cat.sizeType" class="size-preview">{{ sizePreview(cat.sizeType.id) }}</div>
                      </div>
                      <div class="list-item-actions">
                        <button class="btn btn-sm btn-warning btn-icon" @click="startEdit('category', cat)" :disabled="isProcessing" title="Editar" :aria-label="`Editar categoría ${cat.name}`">✎</button>
                        <button class="btn btn-sm btn-danger btn-icon"  @click="handleDelete('category', cat.id)" :disabled="isProcessing" title="Eliminar" :aria-label="`Eliminar categoría ${cat.name}`">✕</button>
                      </div>
                    </template>
                    <template v-else>
                      <div class="flex-1 d-flex gap-2 flex-wrap">
                        <input v-model.trim="editingData.name" class="form-control form-control-sm flex-1"
                          :class="{ 'is-invalid': errors.editing }" style="min-width:140px"
                          aria-label="Nombre de la categoría"
                          @keyup.enter="handleSaveEdit('category', cat.id)"
                          @keyup.esc="cancelEdit" />
                        <select v-model.number="editingData.sizeTypeId" class="form-select form-select-sm" style="width:auto" aria-label="Talles" :disabled="isProcessing">
                          <option value="">Sin talle</option>
                          <option v-for="t in sizeTypes" :key="t.id" :value="t.id">{{ t.name }}</option>
                        </select>
                        <select v-model="editingData.packageSize" class="form-select form-select-sm" style="width:auto" aria-label="Caja de envío" :disabled="isProcessing">
                          <option value="">{{ defaultPackageLabel }}</option>
                          <option v-for="p in packageSizes" :key="p.code" :value="p.code">{{ packageLabel(p) }}</option>
                        </select>
                        <input v-model.trim="editingData.section" list="category-sections" class="form-control form-control-sm" style="width:auto; min-width:140px"
                          placeholder="Sección (opcional)" aria-label="Sección en la tienda" :disabled="isProcessing"
                          @keyup.enter="handleSaveEdit('category', cat.id)" @keyup.esc="cancelEdit" />
                        <span v-if="errors.editing" class="invalid-feedback d-block">{{ errors.editing }}</span>
                      </div>
                      <div class="list-item-actions">
                        <button class="btn btn-sm btn-primary btn-icon" @click="handleSaveEdit('category', cat.id)" :disabled="isProcessing" aria-label="Guardar cambios">✓</button>
                        <button class="btn btn-sm btn-secondary btn-icon" @click="cancelEdit" :disabled="isProcessing" aria-label="Cancelar edición">✕</button>
                      </div>
                    </template>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ── PRODUCTOS ─────────────────────────────────── -->
        <div v-else-if="activeTab === 'products'" class="slide-up">
          <div class="tac-card">
            <div class="tac-card-header">
              <h5>Productos</h5>
              <div class="d-flex gap-2 align-items-center products-toolbar">
                <div class="search-wrapper">
                  <span class="search-icon" aria-hidden="true">⌕</span>
                  <input v-model="filters.productSearch" class="form-control form-control-sm search-input"
                    placeholder="Buscar producto..." aria-label="Buscar producto" />
                  <button v-if="filters.productSearch" class="search-clear" @click="filters.productSearch = ''" aria-label="Limpiar búsqueda">✕</button>
                </div>
                <select v-if="!showArchived" v-model.number="productPageSize" class="form-select form-select-sm" style="width:auto" aria-label="Cantidad de productos por página">
                  <option :value="10">10</option>
                  <option :value="20">20</option>
                  <option :value="50">50</option>
                </select>
                <button class="btn btn-sm btn-secondary text-nowrap" @click="toggleArchived" :disabled="isProcessing" :aria-pressed="showArchived">
                  {{ showArchived ? '‹ Volver a activos' : 'Ver archivados' }}
                </button>
              </div>
            </div>
            <div v-if="showArchived" class="tac-card-body">
              <p class="text-muted small mb-3">
                Productos que ya no se venden pero tienen ventas registradas. No aparecen en stock, ventas ni tienda.
                Al restaurarlos vuelven a la lista sin publicar.
              </p>
              <div v-if="loadingArchived" class="empty-state"><p>Cargando...</p></div>
              <div v-else-if="filteredArchived.length === 0" class="empty-state">
                <div class="empty-state-icon">◈</div>
                <p>{{ archivedProducts.length === 0 ? 'No hay productos archivados' : 'Sin resultados' }}</p>
              </div>
              <div v-else class="table-responsive">
                <table class="tac-table tac-stack">
                  <thead>
                    <tr>
                      <th scope="col">Producto</th>
                      <th scope="col" class="text-end">💳 Tarjeta</th>
                      <th scope="col" class="text-end">💵 Efectivo</th>
                      <th scope="col">Categoría</th>
                      <th scope="col" class="text-center" style="width:130px">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="prod in filteredArchived" :key="prod.id">
                      <td class="fw-bold stack-title">{{ prod.name }}</td>
                      <td class="text-end" data-label="💳 Tarjeta"><span class="badge badge-crimson">${{ prod.price?.toFixed(2) }}</span></td>
                      <td class="text-end" data-label="💵 Efectivo"><span class="badge badge-steel">${{ prod.priceCash?.toFixed(2) ?? '—' }}</span></td>
                      <td data-label="Categoría"><span class="chip">{{ prod.category?.name || '—' }}</span></td>
                      <td class="text-center">
                        <button class="btn btn-sm btn-primary" @click="handleRestore(prod)" :disabled="isProcessing" :aria-label="`Restaurar producto ${prod.name}`">Restaurar</button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div v-else class="tac-card-body">
              <!-- Add form -->
              <form @submit.prevent="handleAddProduct" class="section-form mb-3">
                <div class="row g-2 align-items-end">
                  <div class="col-md-3">
                    <div class="form-group">
                      <label for="new-product-name">Nombre *</label>
                      <input id="new-product-name" v-model.trim="forms.product.name" class="form-control"
                        :class="{ 'is-invalid': errors.productName }"
                        placeholder="Nombre del producto" :disabled="isProcessing" />
                      <span v-if="errors.productName" class="invalid-feedback">{{ errors.productName }}</span>
                    </div>
                  </div>
                  <div class="col-md-2">
                    <div class="form-group">
                      <label for="new-product-price">💳 Tarjeta *</label>
                      <div class="input-group">
                        <span class="input-group-text" aria-hidden="true">$</span>
                        <input id="new-product-price" v-model.number="forms.product.price" class="form-control"
                          :class="{ 'is-invalid': errors.productPrice }"
                          type="number" min="0" step="0.01" placeholder="0.00" :disabled="isProcessing" @focus="$event.target.select()" />
                      </div>
                      <span v-if="errors.productPrice" class="invalid-feedback d-block">{{ errors.productPrice }}</span>
                    </div>
                  </div>
                  <div class="col-md-2">
                    <div class="form-group">
                      <label for="new-product-price-cash">💵 Efectivo *</label>
                      <div class="input-group">
                        <span class="input-group-text" aria-hidden="true">$</span>
                        <input id="new-product-price-cash" v-model.number="forms.product.priceCash" class="form-control"
                          :class="{ 'is-invalid': errors.productPriceCash }"
                          type="number" min="0" step="0.01" placeholder="0.00" :disabled="isProcessing" @focus="$event.target.select()" />
                      </div>
                      <span v-if="errors.productPriceCash" class="invalid-feedback d-block">{{ errors.productPriceCash }}</span>
                    </div>
                  </div>
                  <div class="col-md-3">
                    <div class="form-group">
                      <label for="new-product-category">Categoría *</label>
                      <select id="new-product-category" v-model.number="forms.product.categoryId" class="form-select"
                        :class="{ 'is-invalid': errors.productCategory }" :disabled="isProcessing">
                        <option value="" disabled>Seleccionar</option>
                        <optgroup v-for="g in categoriesBySection" :key="g.key" :label="g.name">
                          <option v-for="c in g.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
                        </optgroup>
                      </select>
                      <span v-if="errors.productCategory" class="invalid-feedback">{{ errors.productCategory }}</span>
                    </div>
                  </div>
                  <div class="col-md-2">
                    <button type="submit" class="btn btn-primary w-100" :disabled="!canAddProduct || isProcessing || isUploadingImage">
                      <span v-if="isProcessing" class="spinner spinner-sm"></span>
                      <span v-else>+ Agregar</span>
                    </button>
                  </div>
                </div>

                <!-- Campos de tienda online -->
                <div class="row g-2 mt-1">
                  <div class="col-md-5">
                    <div class="form-group">
                      <label for="new-product-description">Descripción (tienda online)</label>
                      <textarea id="new-product-description" v-model.trim="forms.product.description" class="form-control form-control-sm" rows="1" :disabled="isProcessing"></textarea>
                    </div>
                  </div>
                  <div class="col-12 order-last">
                    <div class="form-group">
                      <label for="new-product-images">Fotos (tienda online)</label>
                      <ImageListEditor v-model="forms.product.images" folder="products" input-id="new-product-images" :disabled="isProcessing"
                        @uploading="isUploadingImage = $event" @error="showToast('error', $event)" />
                    </div>
                  </div>
                  <div class="col-md-2">
                    <div class="form-group">
                      <label for="new-product-weight">Peso (kg)</label>
                      <input id="new-product-weight" v-model.number="forms.product.weightKg" type="number" min="0" step="0.1" class="form-control form-control-sm" :disabled="isProcessing" />
                    </div>
                  </div>
                  <div class="col-md-2">
                    <div class="form-group">
                      <label for="new-product-package">Caja de envío</label>
                      <select id="new-product-package" v-model="forms.product.packageSize" class="form-select form-select-sm" :disabled="isProcessing">
                        <option value="">La de la categoría</option>
                        <option v-for="p in packageSizes" :key="p.code" :value="p.code">{{ p.label }}</option>
                      </select>
                    </div>
                  </div>
                  <div class="col-md-2">
                    <div class="form-check" style="margin-top:1.6rem">
                      <input v-model="forms.product.published" type="checkbox" id="product-published" class="form-check-input" :disabled="isProcessing" />
                      <label for="product-published" class="form-check-label">Publicar en tienda</label>
                    </div>
                  </div>
                </div>
              </form>

              <!-- Table -->
              <div v-if="filteredProducts.length === 0" class="empty-state">
                <div class="empty-state-icon">◈</div>
                <p>{{ products.length === 0 ? 'Sin productos' : 'Sin resultados' }}</p>
              </div>

              <div v-else class="table-responsive">
                <table class="tac-table tac-stack">
                  <thead>
                    <tr>
                      <th scope="col">Producto</th>
                      <th scope="col" class="text-end">💳 Tarjeta</th>
                      <th scope="col" class="text-end">💵 Efectivo</th>
                      <th scope="col">Categoría</th>
                      <th scope="col" class="text-center" style="width:130px">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="prod in paginatedProducts" :key="prod.id">
                      <!-- View -->
                      <template v-if="editingId !== prod.id">
                        <td class="fw-bold stack-title">{{ prod.name }}</td>
                        <td class="text-end" data-label="💳 Tarjeta"><span class="badge badge-crimson">${{ prod.price?.toFixed(2) }}</span></td>
                        <td class="text-end" data-label="💵 Efectivo"><span class="badge badge-steel">${{ prod.priceCash?.toFixed(2) ?? '—' }}</span></td>
                        <td data-label="Categoría"><span class="chip">{{ prod.category?.name || '—' }}</span></td>
                      </template>
                      <!-- Edit -->
                      <td v-else colspan="4" class="stack-block">
                        <div class="row g-2">
                          <div class="col-md-3">
                            <input v-model.trim="editingData.name" class="form-control form-control-sm" placeholder="Nombre" aria-label="Nombre del producto" :disabled="isProcessing" />
                          </div>
                          <div class="col-md-2">
                            <div class="input-group">
                              <span class="input-group-text" aria-hidden="true">$</span>
                              <input v-model.number="editingData.price" class="form-control form-control-sm" type="number" min="0" step="0.01" placeholder="Tarjeta" aria-label="Precio con tarjeta" :disabled="isProcessing" @focus="$event.target.select()" />
                            </div>
                          </div>
                          <div class="col-md-2">
                            <div class="input-group">
                              <span class="input-group-text" aria-hidden="true">$</span>
                              <input v-model.number="editingData.priceCash" class="form-control form-control-sm" type="number" min="0" step="0.01" placeholder="Efectivo" aria-label="Precio en efectivo" :disabled="isProcessing" @focus="$event.target.select()" />
                            </div>
                          </div>
                          <div class="col-md-5">
                            <select v-model.number="editingData.categoryId" class="form-select form-select-sm" aria-label="Categoría" :disabled="isProcessing">
                              <option value="" disabled>Categoría</option>
                              <optgroup v-for="g in categoriesBySection" :key="g.key" :label="g.name">
                          <option v-for="c in g.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
                        </optgroup>
                            </select>
                          </div>
                          <div class="col-md-5">
                            <textarea v-model.trim="editingData.description" class="form-control form-control-sm" rows="1" placeholder="Descripción" aria-label="Descripción" :disabled="isProcessing"></textarea>
                          </div>
                          <div class="col-12 order-last">
                            <ImageListEditor v-model="editingData.images" folder="products" :disabled="isProcessing || loadingEditImages"
                              @uploading="isUploadingImage = $event" @error="showToast('error', $event)" />
                          </div>
                          <div class="col-md-2">
                            <input v-model.number="editingData.weightKg" type="number" min="0" step="0.1" class="form-control form-control-sm" placeholder="Peso (kg)" aria-label="Peso en kilogramos" :disabled="isProcessing" />
                          </div>
                          <div class="col-md-2">
                            <select v-model="editingData.packageSize" class="form-select form-select-sm" aria-label="Caja de envío" :disabled="isProcessing">
                              <option value="">Caja: la de la categoría</option>
                              <option v-for="p in packageSizes" :key="p.code" :value="p.code">Caja {{ p.label }}</option>
                            </select>
                          </div>
                          <div class="col-md-2">
                            <div class="form-check" style="margin-top:.4rem">
                              <input v-model="editingData.published" type="checkbox" id="product-edit-published" class="form-check-input" :disabled="isProcessing" />
                              <label for="product-edit-published" class="form-check-label">Publicar</label>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td class="text-center">
                        <div class="d-flex justify-content-center gap-1">
                          <template v-if="editingId !== prod.id">
                            <button class="btn btn-sm btn-warning btn-icon" @click="startEdit('product', prod)" :disabled="isProcessing" :aria-label="`Editar producto ${prod.name}`">✎</button>
                            <button class="btn btn-sm btn-danger btn-icon"  @click="handleDeleteProduct(prod)" :disabled="isProcessing" :aria-label="`Eliminar producto ${prod.name}`">✕</button>
                          </template>
                          <template v-else>
                            <button class="btn btn-sm btn-primary btn-icon"  @click="handleSaveEdit('product', prod.id)" :disabled="isProcessing || isUploadingImage || loadingEditImages" aria-label="Guardar cambios">✓</button>
                            <button class="btn btn-sm btn-secondary btn-icon" @click="cancelEdit" :disabled="isProcessing" aria-label="Cancelar edición">✕</button>
                          </template>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>

                <!-- Paginación -->
                <nav v-if="totalProductPages > 1" class="pagination-bar" aria-label="Paginación de productos">
                  <span class="pagination-info">
                    {{ (productPage - 1) * productPageSize + 1 }}–{{ Math.min(productPage * productPageSize, filteredProducts.length) }}
                    de {{ filteredProducts.length }} productos
                  </span>
                  <div class="pagination-controls">
                    <button class="btn btn-sm btn-secondary" @click="productPage = 1" :disabled="productPage <= 1" title="Primera" aria-label="Primera página">«</button>
                    <button class="btn btn-sm btn-secondary" @click="productPage--" :disabled="productPage <= 1" title="Anterior" aria-label="Página anterior">‹</button>
                    <span class="pagination-pages">
                      <button
                        v-for="p in pageNumbers"
                        :key="p"
                        class="btn btn-sm"
                        :class="p === productPage ? 'btn-primary' : 'btn-secondary'"
                        :aria-current="p === productPage ? 'page' : null"
                        :aria-label="`Página ${p}`"
                        @click="productPage = p"
                      >{{ p }}</button>
                    </span>
                    <button class="btn btn-sm btn-secondary" @click="productPage++" :disabled="productPage >= totalProductPages" title="Siguiente" aria-label="Página siguiente">›</button>
                    <button class="btn btn-sm btn-secondary" @click="productPage = totalProductPages" :disabled="productPage >= totalProductPages" title="Última" aria-label="Última página">»</button>
                  </div>
                </nav>
              </div>
            </div>
          </div>
        </div>

        <!-- ── TALLES ────────────────────────────────────── -->
        <div v-else-if="activeTab === 'sizes'" class="slide-up">
          <div class="tac-card mb-3">
            <div class="tac-card-header">
              <h5>Listas de talles</h5>
            </div>
            <div class="tac-card-body">
              <p class="text-muted small mb-3">
                Armá una lista por cada forma de medir: Ropa (S, M, L...), Pantalones (38, 40, 42...), Calzado (36, 37...), Anzuelos...
                Después, en <strong>Categorías</strong>, elegís qué lista usa cada una. Los talles se muestran en el orden de la lista: movelos con ‹ ›.
              </p>
              <form @submit.prevent="handleAddSizeType" class="section-form d-flex gap-2 align-items-end flex-wrap">
                <div class="form-group flex-1">
                  <label for="new-size-type-name">Nueva lista</label>
                  <input id="new-size-type-name" v-model.trim="forms.sizeType.name" class="form-control"
                    placeholder="Ej: Ropa, Calzado, Anzuelos, Tanzas..." :disabled="isProcessing" />
                </div>
                <button type="submit" class="btn btn-primary" :disabled="!forms.sizeType.name || isProcessing">+ Crear lista</button>
              </form>
            </div>
          </div>

          <div v-for="list in sizeLists" :key="list.key" class="tac-card mb-3">
            <div class="tac-card-header size-list-header">
              <template v-if="!list.id || editingId !== list.id || editingType !== 'sizeType'">
                <div>
                  <h5>{{ list.name }}</h5>
                  <div class="size-preview">
                    <template v-if="!list.id">Sirven para cualquier categoría</template>
                    <template v-else-if="categoriesUsing(list.id).length">Usada en: {{ categoriesUsing(list.id).join(', ') }}</template>
                    <template v-else>Todavía ninguna categoría la usa</template>
                  </div>
                </div>
                <div v-if="list.id" class="d-flex gap-1">
                  <button class="btn btn-sm btn-warning btn-icon" @click="startEdit('sizeType', list)" :disabled="isProcessing" :aria-label="`Renombrar lista ${list.name}`">✎</button>
                  <button class="btn btn-sm btn-danger btn-icon"  @click="handleDelete('sizeType', list.id)" :disabled="isProcessing" :aria-label="`Eliminar lista ${list.name}`">✕</button>
                </div>
              </template>
              <template v-else>
                <input v-model.trim="editingName" class="form-control form-control-sm flex-1" style="min-width:120px"
                  aria-label="Nombre de la lista" @keyup.enter="handleSaveEdit('sizeType', list.id)" @keyup.esc="cancelEdit" :disabled="isProcessing" />
                <div class="d-flex gap-1">
                  <button class="btn btn-sm btn-primary btn-icon"   @click="handleSaveEdit('sizeType', list.id)" :disabled="isProcessing" aria-label="Guardar cambios">✓</button>
                  <button class="btn btn-sm btn-secondary btn-icon" @click="cancelEdit" :disabled="isProcessing" aria-label="Cancelar edición">✕</button>
                </div>
              </template>
            </div>
            <div class="tac-card-body">
              <p v-if="!list.sizes.length" class="text-muted small">Lista vacía: agregá sus talles abajo.</p>
              <ol v-else class="size-chips">
                <li v-for="(size, i) in list.sizes" :key="size.id" class="size-item">
                  <template v-if="editingId !== size.id || editingType !== 'size'">
                    <button class="btn btn-sm btn-secondary btn-icon" @click="handleMoveSize(size, -1)" :disabled="isProcessing || i === 0" :aria-label="`Mover ${size.name} antes`">‹</button>
                    <span class="size-label">{{ size.name }}</span>
                    <button class="btn btn-sm btn-secondary btn-icon" @click="handleMoveSize(size, 1)" :disabled="isProcessing || i === list.sizes.length - 1" :aria-label="`Mover ${size.name} después`">›</button>
                    <button class="btn btn-sm btn-warning btn-icon" @click="startEdit('size', size)" :disabled="isProcessing" :aria-label="`Editar talle ${size.name}`">✎</button>
                    <button class="btn btn-sm btn-danger btn-icon"  @click="handleDelete('size', size.id)" :disabled="isProcessing" :aria-label="`Eliminar talle ${size.name}`">✕</button>
                  </template>
                  <template v-else>
                    <input v-model.trim="editingName" class="form-control form-control-sm" style="width:6rem"
                      aria-label="Nombre del talle"
                      @keyup.enter="handleSaveEdit('size', size.id)"
                      @keyup.esc="cancelEdit" :disabled="isProcessing" />
                    <button class="btn btn-sm btn-primary btn-icon"   @click="handleSaveEdit('size', size.id)" :disabled="isProcessing" aria-label="Guardar cambios">✓</button>
                    <button class="btn btn-sm btn-secondary btn-icon" @click="cancelEdit" :disabled="isProcessing" aria-label="Cancelar edición">✕</button>
                  </template>
                </li>
              </ol>
              <form @submit.prevent="handleAddSizes(list)" class="d-flex gap-2 align-items-end flex-wrap mt-3">
                <div class="form-group flex-1">
                  <label :for="`new-sizes-${list.key}`">Agregar talles a {{ list.name }}</label>
                  <input :id="`new-sizes-${list.key}`" v-model="newSizes[list.key]" class="form-control"
                    placeholder="Uno o varios separados por coma. Ej: 46, 48, 50" :disabled="isProcessing" />
                </div>
                <button type="submit" class="btn btn-secondary" :disabled="!(newSizes[list.key] || '').trim() || isProcessing">+ Agregar</button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <!-- ── CARTELES DE LA PORTADA ─────────────────────── -->
        <Banners v-if="activeTab === 'banners'" @toast="showToast" @count="bannerCount = $event" />

      <!-- ── USUARIOS ──────────────────────────────────── -->
        <div v-if="activeTab === 'users'" class="slide-up">
          <div class="tac-card">
            <div class="tac-card-header">
              <h5>Crear Usuario</h5>
            </div>
            <div class="tac-card-body">
              <form @submit.prevent="handleAddUser" class="section-form">
                <div class="row g-2 align-items-end">
                  <div class="col-md-4">
                    <div class="form-group">
                      <label for="new-user-username">Usuario *</label>
                      <input id="new-user-username" v-model.trim="forms.user.username" class="form-control"
                        :class="{ 'is-invalid': errors.userName }"
                        placeholder="Nombre de usuario" :disabled="isProcessing" />
                      <span v-if="errors.userName" class="invalid-feedback">{{ errors.userName }}</span>
                    </div>
                  </div>
                  <div class="col-md-4">
                    <div class="form-group">
                      <label for="new-user-password">Contraseña *</label>
                      <input id="new-user-password" v-model="forms.user.password" type="password" class="form-control"
                        :class="{ 'is-invalid': errors.userPassword }"
                        placeholder="Contraseña" :disabled="isProcessing" />
                      <span v-if="errors.userPassword" class="invalid-feedback">{{ errors.userPassword }}</span>
                    </div>
                  </div>
                  <div class="col-md-2">
                    <div class="form-group">
                      <label for="new-user-role">Rol *</label>
                      <select id="new-user-role" v-model="forms.user.role" class="form-select" :disabled="isProcessing">
                        <option value="USER">USER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </div>
                  </div>
                  <div class="col-md-2">
                    <button type="submit" class="btn btn-primary w-100"
                      :disabled="!forms.user.username || !forms.user.password || isProcessing">
                      <span v-if="isProcessing" class="spinner spinner-sm"></span>
                      <span v-else>+ Crear</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>

      <!-- Toast -->
      <transition name="toast">
        <div v-if="toast.show" class="tac-toast" :class="`tac-toast-${toast.type}`" role="status" aria-live="polite">
          {{ toast.message }}
        </div>
      </transition>
    </div>
  </BaseLayout>
</template>

<script>
import { confirmar } from '@/services/confirmDialog'
import BaseLayout from './BaseLayout.vue'
import { getAllCategories, getCategorySections, addCategory, deleteCategory, editCategory } from '../services/categoryService'
import { getAllProducts, addProduct, deleteProduct, editProduct, getArchivedProducts, restoreProduct } from '../services/productService'
import { getProductImages, saveProductImages } from '../services/productImageService'
import ImageListEditor from './admin/ImageListEditor.vue'
import Banners from './admin/Banners.vue'
import { getAllSizes, addSizes, moveSize, deleteSize, editSize } from '../services/sizeService'
import { getAllSizeTypes, saveSizeType, deleteSizeType } from '../services/sizeTypeService'
import { getPackageSizes } from '../services/storeService'
import { register } from '../services/authService'

export default {
  name: 'Admin',
  components: { BaseLayout, ImageListEditor, Banners },
  data() {
    return {
      activeTab: 'categories',
      bannerCount: null,
      categories: [], sections: [], products: [], sizes: [], sizeTypes: [], packageSizes: [],
      forms: {
        category: { name: '', section: '', sizeTypeId: '', packageSize: '' },
        sizeType: { name: '' },
        product: { name: '', price: '', priceCash: '', categoryId: '', description: '', images: [], published: false, weightKg: '', packageSize: '' },
        user: { username: '', password: '', role: 'USER' }
      },
      editingId: null, editingType: null, editingName: '', editingData: {},
      filters: { productSearch: '' },
      newSizes: {},
      productPage: 1,
      productPageSize: 10,
      showArchived: false, archivedProducts: [], loadingArchived: false,
      isLoading: false, isProcessing: false, isUploadingImage: false, loadingEditImages: false,
      errors: {},
      toast: { show: false, type: 'success', message: '' }
    }
  },
  computed: {
    defaultPackageLabel() {
      const p = this.packageSizes.find(x => x.defaultSize)
      return p ? `Por defecto (${p.label})` : 'Por defecto'
    },
    filteredProducts() {
      const s = this.filters.productSearch.toLowerCase()
      return this.products.filter(p =>
        p.name.toLowerCase().includes(s) ||
        (p.category?.name || '').toLowerCase().includes(s)
      )
    },
    filteredArchived() {
      const s = this.filters.productSearch.toLowerCase()
      return this.archivedProducts.filter(p =>
        p.name.toLowerCase().includes(s) ||
        (p.category?.name || '').toLowerCase().includes(s)
      )
    },
    paginatedProducts() {
      const start = (this.productPage - 1) * this.productPageSize
      return this.filteredProducts.slice(start, start + this.productPageSize)
    },
    totalProductPages() {
      return Math.max(1, Math.ceil(this.filteredProducts.length / this.productPageSize))
    },
    pageNumbers() {
      const total = this.totalProductPages
      const current = this.productPage
      const delta = 2
      const pages = []
      for (let i = Math.max(1, current - delta); i <= Math.min(total, current + delta); i++) {
        pages.push(i)
      }
      return pages
    },
    // Listas de talles con sus talles (ya vienen ordenados del backend); al final los generales
    sizeLists() {
      const lists = this.sizeTypes.map(t => ({ key: t.id, id: t.id, name: t.name, sizes: this.sizesOfType(t.id) }))
      const general = this.sizes.filter(sz => !sz.sizeType)
      if (general.length) lists.push({ key: 'general', id: null, name: 'Talles generales', sizes: general })
      return lists
    },
    // Categorías agrupadas por sección de la tienda; las que no tienen sección, al final
    categoriesBySection() {
      const byName = (a, b) => a.name.localeCompare(b.name)
      const groups = new Map()
      this.categories.forEach(c => {
        const key = c.section || ''
        if (!groups.has(key)) groups.set(key, { key, name: c.section || 'Sin sección', categories: [] })
        groups.get(key).categories.push(c)
      })
      return [...groups.values()]
        .sort((a, b) => (a.key === '') - (b.key === '') || a.name.localeCompare(b.name))
        .map(g => ({ ...g, categories: g.categories.sort(byName) }))
    },
    canAddProduct() {
      const { price, priceCash } = this.forms.product
      return this.forms.product.name && price !== '' && price >= 0 && priceCash !== '' && priceCash >= 0 && this.forms.product.categoryId
    }
  },
  watch: {
    'filters.productSearch'() { this.productPage = 1 },
    'productPageSize'() { this.productPage = 1 }
  },
  mounted() { this.initializeData() },
  methods: {
    async initializeData() {
      this.isLoading = true
      try { await Promise.all([this.fetchCategories(), this.fetchProducts(), this.fetchSizes(), this.fetchSizeTypes(), this.fetchPackageSizes()]) }
      catch { this.showToast('error', 'Error al cargar datos') }
      finally { this.isLoading = false }
    },
    switchTab(tab) { this.activeTab = tab; this.cancelEdit(); this.errors = {} },

    async fetchCategories() {
      const [cats, sections] = await Promise.all([getAllCategories(), getCategorySections()])
      this.categories = cats.data || []
      this.sections = sections.data || []
    },
    async fetchProducts()   { this.products   = (await getAllProducts()).data   || [] },
    async fetchSizes()      { this.sizes       = (await getAllSizes()).data      || [] },
    async fetchSizeTypes()  { this.sizeTypes   = (await getAllSizeTypes()).data  || [] },
    async fetchPackageSizes() { this.packageSizes = (await getPackageSizes()).data || [] },
    packageLabel(p) { return `${p.label} (${p.lengthCm}×${p.widthCm}×${p.heightCm} cm)` },
    // Sin caja asignada se usa la de por defecto que informa el backend.
    packageName(code) {
      const p = this.packageSizes.find(x => x.code === code) || this.packageSizes.find(x => x.defaultSize)
      return p ? p.label : ''
    },

    sizesOfType(typeId) { return this.sizes.filter(sz => sz.sizeType?.id === typeId) },
    categoriesUsing(typeId) { return this.categories.filter(c => c.sizeType?.id === typeId).map(c => c.name).sort() },
    // "XS · S · M · L…" para mostrar qué talles ofrece una lista
    sizePreview(typeId) {
      const names = this.sizesOfType(typeId).map(sz => sz.name)
      if (!names.length) return 'la lista está vacía'
      return names.length > 10 ? names.slice(0, 10).join(' · ') + ' …' : names.join(' · ')
    },

    async handleAddCategory() {
      if (!this.forms.category.name) { this.errors.categoryName = 'Requerido'; return }
      this.isProcessing = true
      try {
        await addCategory(this.forms.category)
        this.forms.category = { name: '', section: '', sizeTypeId: '', packageSize: '' }
        await this.fetchCategories()
        this.showToast('success', 'Categoría agregada')
      } catch (e) { this.showToast('error', e.response?.data?.message || 'Error al agregar') }
      finally { this.isProcessing = false }
    },

    async handleAddProduct() {
      this.errors = {}
      if (!this.forms.product.name)       { this.errors.productName = 'Requerido'; return }
      if (this.forms.product.price < 0)      { this.errors.productPrice = 'Precio inválido'; return }
      if (this.forms.product.priceCash < 0) { this.errors.productPriceCash = 'Precio inválido'; return }
      if (!this.forms.product.categoryId)   { this.errors.productCategory = 'Seleccione categoría'; return }
      this.isProcessing = true
      try {
        const { images, ...product } = this.forms.product
        const res = await addProduct({ ...product, packageSize: product.packageSize || null, imageUrl: images[0] || '' })
        if (images.length) await saveProductImages(res.data.id, images)
        this.forms.product = { name: '', price: '', priceCash: '', categoryId: '', description: '', images: [], published: false, weightKg: '', packageSize: '' }
        await this.fetchProducts()
        this.showToast('success', 'Producto agregado')
      } catch { this.showToast('error', 'Error al agregar') }
      finally { this.isProcessing = false }
    },


    async handleAddSizes(list) {
      const names = (this.newSizes[list.key] || '').trim()
      if (!names) return
      this.isProcessing = true
      try {
        const { data } = await addSizes(list.id, names)
        this.newSizes[list.key] = ''
        await this.fetchSizes()
        this.showToast('success', data.length === 1 ? 'Talle agregado' : `${data.length} talles agregados`)
      } catch (e) { this.showToast('error', e.response?.data?.message || 'Error al agregar') }
      finally { this.isProcessing = false }
    },

    async handleMoveSize(size, direction) {
      this.isProcessing = true
      try {
        await moveSize(size.id, direction)
        await this.fetchSizes()
      } catch (e) { this.showToast('error', e.response?.data?.message || 'Error al mover') }
      finally { this.isProcessing = false }
    },

    async handleAddSizeType() {
      if (!this.forms.sizeType.name) return
      this.isProcessing = true
      try {
        await saveSizeType({ name: this.forms.sizeType.name })
        this.forms.sizeType.name = ''
        await this.fetchSizeTypes()
        this.showToast('success', 'Lista creada')
      } catch (e) { this.showToast('error', e.response?.data?.message || 'Error al agregar') }
      finally { this.isProcessing = false }
    },

    startEdit(type, item) {
      this.editingId = item.id; this.editingType = type
      if (type === 'product') {
        this.editingData = {
          name: item.name, price: item.price || '', priceCash: item.priceCash || '', categoryId: item.category?.id || '',
          description: item.description || '', images: item.imageUrl ? [item.imageUrl] : [], published: item.published || false, weightKg: item.weightKg || '',
          packageSize: item.packageSize || ''
        }
        this.loadEditImages(item.id)
      } else if (type === 'category') {
        this.editingData = { name: item.name, section: item.section || '', sizeTypeId: item.sizeType?.id || '', packageSize: item.packageSize || '' }
      } else if (type === 'size') {
        this.editingName = item.name
        this.editingData = { sizeTypeId: item.sizeType?.id || '' }
      } else {
        this.editingName = item.name
      }
    },
    async loadEditImages(productId) {
      this.loadingEditImages = true
      try {
        const res = await getProductImages(productId)
        if (this.editingId === productId && this.editingType === 'product') this.editingData.images = res.data
      } catch {
        // Si falla, queda la portada actual y se puede seguir editando.
      } finally {
        this.loadingEditImages = false
      }
    },
    cancelEdit() { this.editingId = null; this.editingName = ''; this.editingData = {}; this.errors = {} },

    async handleSaveEdit(type, id) {
      this.isProcessing = true
      try {
        if (type === 'category') {
          if (!this.editingData.name?.trim()) { this.errors.editing = 'Requerido'; return }
          await editCategory({ id, ...this.editingData })
          await Promise.all([this.fetchCategories(), this.fetchProducts()])
        } else if (type === 'product') {
          if (!this.editingData.name || !this.editingData.price || this.editingData.priceCash == null || this.editingData.priceCash === '' || !this.editingData.categoryId) {
            this.showToast('error', 'Complete todos los campos'); return
          }
          const { images, ...product } = this.editingData
          await editProduct({ id, ...product, packageSize: product.packageSize || null, imageUrl: images[0] || '' })
          await saveProductImages(id, images)
          await this.fetchProducts()
        } else if (type === 'size') {
          if (!this.editingName.trim()) { this.errors.editing = 'Requerido'; return }
          await editSize(id, this.editingName, this.editingData.sizeTypeId || null)
          await this.fetchSizes()
        } else if (type === 'sizeType') {
          if (!this.editingName.trim()) { this.errors.editing = 'Requerido'; return }
          await saveSizeType({ id, name: this.editingName })
          await Promise.all([this.fetchSizeTypes(), this.fetchSizes(), this.fetchCategories()])
        }
        this.cancelEdit()
        this.showToast('success', 'Actualizado correctamente')
      } catch (e) { this.showToast('error', e.response?.data?.message || 'Error al actualizar') }
      finally { this.isProcessing = false }
    },

    async handleDelete(type, id) {
      const label = { category: 'la categoría', product: 'el producto', size: 'el talle', sizeType: 'la lista de talles' }[type] || 'el elemento'
      if (!(await confirmar({ title: 'Confirmar eliminación', message: `¿Eliminar ${label}?`, confirmText: 'Eliminar', danger: true }))) return
      this.isProcessing = true
      try {
        if (type === 'category') { await deleteCategory(id); await this.fetchCategories() }
        else if (type === 'product') { await deleteProduct(id); await this.fetchProducts() }
        else if (type === 'size') { await deleteSize(id); await this.fetchSizes() }
        else if (type === 'sizeType') { await deleteSizeType(id); await this.fetchSizeTypes() }
        this.showToast('success', 'Eliminado')
      } catch (e) { this.showToast('error', e.response?.data?.message || 'Error al eliminar') }
      finally { this.isProcessing = false }
    },

    async handleDeleteProduct(prod) {
      if (!(await confirmar({ title: 'Eliminar producto', message: `¿Eliminar "${prod.name}"?\n\nSi tiene ventas registradas se archiva en vez de borrarse (lo podés restaurar desde "Ver archivados").`, confirmText: 'Eliminar', danger: true }))) return
      this.isProcessing = true
      try {
        const { data } = await deleteProduct(prod.id)
        await this.fetchProducts()
        if (data?.result === 'ARCHIVED') this.showToast('success', `"${prod.name}" archivado (tiene ventas registradas)`)
        else this.showToast('success', 'Eliminado')
      } catch (e) {
        this.showToast('error', e.response?.data?.message || 'Error al eliminar')
      } finally { this.isProcessing = false }
    },

    async toggleArchived() {
      this.cancelEdit()
      this.showArchived = !this.showArchived
      if (!this.showArchived) return
      this.loadingArchived = true
      try { this.archivedProducts = (await getArchivedProducts()).data || [] }
      catch { this.showToast('error', 'Error al cargar archivados') }
      finally { this.loadingArchived = false }
    },

    async handleRestore(prod) {
      this.isProcessing = true
      try {
        await restoreProduct(prod.id)
        this.archivedProducts = this.archivedProducts.filter(p => p.id !== prod.id)
        await this.fetchProducts()
        this.showToast('success', `"${prod.name}" restaurado (sin publicar)`)
      } catch (e) {
        this.showToast('error', e.response?.data?.message || 'Error al restaurar')
      } finally { this.isProcessing = false }
    },

    async handleAddUser() {
      this.errors = {}
      if (!this.forms.user.username) { this.errors.userName = 'Requerido'; return }
      if (!this.forms.user.password) { this.errors.userPassword = 'Requerido'; return }
      this.isProcessing = true
      try {
        await register(this.forms.user.username, this.forms.user.password, this.forms.user.role)
        this.forms.user = { username: '', password: '', role: 'USER' }
        this.showToast('success', 'Usuario creado correctamente')
      } catch (e) {
        const msg = e.response?.data?.message || 'Error al crear usuario'
        this.showToast('error', msg)
      } finally {
        this.isProcessing = false
      }
    },

    showToast(type, message) {
      this.toast = { show: true, type, message }
      setTimeout(() => { this.toast.show = false }, 3200)
    }
  }
}
</script>

<style scoped>
/* Search input */
.search-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}
.search-icon {
  position: absolute;
  left: 0.55rem;
  color: var(--text-muted);
  font-size: 1rem;
  pointer-events: none;
  line-height: 1;
}
.search-input {
  padding-left: 1.75rem !important;
  padding-right: 1.75rem !important;
  width: 220px;
}
.search-clear {
  position: absolute;
  right: 0.4rem;
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  font-size: 0.7rem;
  padding: 0;
  line-height: 1;
}
.search-clear:hover { color: var(--text-primary); }

/* Pagination */
.pagination-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  border-top: 1px solid var(--border);
  background: var(--bg-surface);
}
.pagination-info {
  font-family: var(--font-display);
  font-size: 0.78rem;
  letter-spacing: 0.04em;
  color: var(--text-muted);
}
.pagination-controls {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}
.pagination-pages {
  display: flex;
  gap: 0.25rem;
}

.size-chips {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.size-chips .size-item { padding: 0.35rem 0.5rem; justify-content: flex-start; gap: 0.25rem; }
.size-chips .size-label { min-width: 2.5rem; text-align: center; }
.size-list-header { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }
.size-preview { font-size: 0.8rem; color: var(--text-muted); margin-top: 0.15rem; }
.size-item {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.6rem 0.9rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  transition: border-color 0.15s;
}

.size-item:hover { border-color: var(--crimson-dark); }

.size-label {
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: 0.05em;
}

/* Toast */
.tac-toast {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  padding: 0.75rem 1.25rem;
  border-radius: var(--radius);
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 0.85rem;
  letter-spacing: 0.04em;
  z-index: 9999;
  box-shadow: var(--shadow-lg);
}

.tac-toast-success { background: var(--crimson); color: var(--text-primary); }
.tac-toast-error   { background: var(--red);   color: #fff; }

.toast-enter-active, .toast-leave-active { transition: all 0.25s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(10px); }

.size-search { width: 200px; }

@media (max-width: 700px) {
  .tac-card-header { flex-wrap: wrap; gap: 0.6rem; align-items: stretch; }
  .products-toolbar { width: 100%; flex-wrap: wrap; }
  .search-wrapper, .search-input { width: 100%; }
  .size-search { width: 100%; }
}

@media (max-width: 480px) {
  .pagination-bar { flex-direction: column; align-items: flex-start; gap: 0.5rem; }
  .pagination-controls { flex-wrap: wrap; }
  .tac-toast { left: 1rem; right: 1rem; bottom: 1rem; text-align: center; }
}
</style>
