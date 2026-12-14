import {
  fetchPaginatedProducts,
  createProductTransaction,
  updateProductTransaction,
  deleteProductById
} from './api_service.js';
import {
  renderLoadingState,
  renderEmptyState,
  renderErrorState
} from './state_ui.js';
import {
  saveSearchPreference,
  loadSearchPreference,
  savePerPagePreference,
  loadPerPagePreference,
  validateTransactionForm,
  debounce
} from './storage_validator.js';
import {
  requireAuthOrRedirect,
  clearAuthSession
} from './auth_storage.js';

// Cek Sesi Login & Role
const session = requireAuthOrRedirect();
const currentUser = session ? session.user : { role: 'user', email: '', username: '' };
const isAdmin = currentUser.role === 'admin';

let currentPage = 1;
let perPage = loadPerPagePreference(5);
let currentSearch = loadSearchPreference();
let editingProductId = null;

const tbodyEl = document.getElementById('product-tbody');
const formEl = document.getElementById('transaction-form');
const formTitleEl = document.getElementById('form-section-title');
const editIdInputEl = document.getElementById('edit_product_id');
const categoryDatalistEl = document.getElementById('category-options');
const searchInputEl = document.getElementById('search-input');
const perPageSelectEl = document.getElementById('per-page-select');
const btnSubmitEl = document.getElementById('btn-submit');
const btnCancelEditEl = document.getElementById('btn-cancel-edit');
const feedbackEl = document.getElementById('feedback-msg');
const pageInfoEl = document.getElementById('pagination-info');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');

const formFields = {
  catInput: document.getElementById('category_name'),
  prodInput: document.getElementById('product_name'),
  priceInput: document.getElementById('price'),
  catErr: document.getElementById('cat-error'),
  prodErr: document.getElementById('prod-error'),
  priceErr: document.getElementById('price-error')
};

// Kembalikan form ke mode Tambah (POST)
const resetFormToCreateMode = () => {
  editingProductId = null;
  if (editIdInputEl) editIdInputEl.value = '';
  formEl.reset();
  if (formTitleEl) formTitleEl.textContent = '1. Input Transaksi Multi-Tabel (Khusus Admin)';
  btnSubmitEl.textContent = 'Simpan Transaksi (POST)';
  if (btnCancelEditEl) btnCancelEditEl.classList.add('hidden');
};

// Mengisi pilihan <datalist> kategori secara otomatis dari kategori yang sudah terdaftar
const populateCategoryOptions = async () => {
  if (!isAdmin || !categoryDatalistEl) return;
  try {
    const envelope = await fetchPaginatedProducts(1, 100, '');
    const allItems = envelope.data || [];

    const uniqueCategories = [
      ...new Set(
        allItems
          .map((item) => (item.category || '').trim())
          .filter((cat) => cat.length > 0 && cat !== 'Tanpa Kategori')
      )
    ].sort((a, b) => a.localeCompare(b));

    categoryDatalistEl.innerHTML = '';
    uniqueCategories.forEach((cat) => {
      const option = document.createElement('option');
      option.value = cat;
      categoryDatalistEl.appendChild(option);
    });
  } catch (err) {
    console.warn('Gagal memuat saran kategori:', err.message);
  }
};

// Terapkan tampilan sesuai role ('admin' vs 'user')
const applyRoleUI = () => {
  const userDisplay = document.getElementById('user-display');
  const roleBadge = document.getElementById('role-badge');
  const adminSection = document.getElementById('admin-section');
  const userBanner = document.getElementById('user-readonly-banner');
  const colActionHeader = document.getElementById('col-action-header');

  userDisplay.textContent = `${currentUser.username} (${currentUser.email})`;
  roleBadge.textContent = currentUser.role;
  roleBadge.classList.add(isAdmin ? 'role-admin' : 'role-user');

  if (isAdmin) {
    adminSection.classList.remove('hidden');
    userBanner.classList.add('hidden');
    colActionHeader.classList.remove('hidden');
  } else {
    adminSection.classList.add('hidden');
    userBanner.classList.remove('hidden');
    colActionHeader.classList.add('hidden');
  }
};

document.getElementById('btn-logout').addEventListener('click', () => {
  clearAuthSession();
  window.location.href = 'login.html';
});

const loadCatalogAsync = async () => {
  const colspan = isAdmin ? 5 : 4;
  renderLoadingState(tbodyEl, colspan);
  btnPrev.disabled = true;
  btnNext.disabled = true;

  try {
    const envelope = await fetchPaginatedProducts(currentPage, perPage, currentSearch);
    const items = envelope.data || [];
    const meta = envelope.pagination;

    if (meta) {
      pageInfoEl.textContent = `Halaman ${meta.current_page} dari ${meta.total_pages || 1} (Total: ${meta.total_items} item)`;
      btnPrev.disabled = meta.current_page <= 1;
      btnNext.disabled = meta.current_page >= meta.total_pages;
    }

    if (items.length === 0) {
      renderEmptyState(tbodyEl, currentSearch, resetSearchFilter, colspan);
      return;
    }

    tbodyEl.innerHTML = '';
    items.forEach((item) => {
      const tr = document.createElement('tr');
      const actionCell = isAdmin
        ? `<td>
            <div class="action-buttons">
              <button
                type="button"
                class="btn-edit"
                data-id="${item.id}"
                data-name="${item.name}"
                data-category="${item.category || ''}"
                data-price="${item.price}"
              >Update</button>
              <button type="button" class="btn-del" data-id="${item.id}">Hapus</button>
            </div>
          </td>`
        : '';
      tr.innerHTML = `
        <td>#${item.id}</td>
        <td>${item.name}</td>
        <td><span class="badge">${item.category || 'Tanpa Kategori'}</span></td>
        <td>Rp ${Number(item.price).toLocaleString('id-ID')}</td>
        ${actionCell}
      `;
      tbodyEl.appendChild(tr);
    });
  } catch (err) {
    pageInfoEl.textContent = 'Koneksi terputus';
    renderErrorState(tbodyEl, err.message, loadCatalogAsync, colspan);
  }
};

if (formEl) {
  formEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!isAdmin) return;
    feedbackEl.textContent = '';

    if (!validateTransactionForm(formFields)) return;

    const isEditMode = editingProductId !== null;
    btnSubmitEl.disabled = true;
    btnSubmitEl.textContent = isEditMode ? 'Memperbarui...' : 'Menyimpan...';

    const payload = {
      category_name: formFields.catInput.value.trim(),
      product_name: formFields.prodInput.value.trim(),
      price: Number(formFields.priceInput.value)
    };

    try {
      if (isEditMode) {
        const res = await updateProductTransaction(editingProductId, payload);
        feedbackEl.style.color = '#15803d';
        feedbackEl.textContent = `✔ ${res.message || 'Produk berhasil diperbarui'} (ID #${editingProductId})`;
        resetFormToCreateMode();
      } else {
        const res = await createProductTransaction(payload);
        feedbackEl.style.color = '#15803d';
        feedbackEl.textContent = `✔ ${res.message} (ID #${res.data.id})`;
        formEl.reset();
        currentPage = 1;
      }
      await loadCatalogAsync();
      await populateCategoryOptions();
    } catch (err) {
      feedbackEl.style.color = '#b91c1c';
      feedbackEl.textContent = `✖ Gagal: ${err.message}`;
    } finally {
      btnSubmitEl.disabled = false;
      btnSubmitEl.textContent = editingProductId !== null
        ? 'Update Transaksi (PUT)'
        : 'Simpan Transaksi (POST)';
    }
  });
}

if (btnCancelEditEl) {
  btnCancelEditEl.addEventListener('click', () => {
    feedbackEl.textContent = '';
    resetFormToCreateMode();
  });
}

const handleDebouncedSearch = debounce((keyword) => {
  currentSearch = keyword;
  saveSearchPreference(currentSearch);
  currentPage = 1;
  loadCatalogAsync();
}, 400);

searchInputEl.addEventListener('input', (event) => {
  handleDebouncedSearch(event.target.value);
});

perPageSelectEl.addEventListener('change', (event) => {
  perPage = Number(event.target.value);
  savePerPagePreference(perPage);
  currentPage = 1;
  loadCatalogAsync();
});

const resetSearchFilter = () => {
  searchInputEl.value = '';
  currentSearch = '';
  saveSearchPreference('');
  currentPage = 1;
  loadCatalogAsync();
};

tbodyEl.addEventListener('click', async (event) => {
  if (!isAdmin) return;

  // 1. Klik tombol Update
  if (event.target.classList.contains('btn-edit')) {
    const btn = event.target;
    editingProductId = btn.getAttribute('data-id');
    if (editIdInputEl) editIdInputEl.value = editingProductId;

    formFields.catInput.value = btn.getAttribute('data-category') || '';
    formFields.prodInput.value = btn.getAttribute('data-name') || '';
    formFields.priceInput.value = btn.getAttribute('data-price') || '';

    if (formTitleEl) formTitleEl.textContent = `1. Edit Produk ID #${editingProductId} (Khusus Admin)`;
    btnSubmitEl.textContent = 'Update Transaksi (PUT)';
    if (btnCancelEditEl) btnCancelEditEl.classList.remove('hidden');
    feedbackEl.textContent = '';

    formEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    formFields.prodInput.focus();
    return;
  }

  // 2. Klik tombol Hapus
  if (event.target.classList.contains('btn-del')) {
    const id = event.target.getAttribute('data-id');
    if (!confirm(`Hapus produk ID #${id}?`)) return;
    try {
      await deleteProductById(id);
      if (editingProductId === id) {
        resetFormToCreateMode();
      }
      await loadCatalogAsync();
      await populateCategoryOptions();
    } catch (err) {
      alert(`Gagal menghapus: ${err.message}`);
    }
  }
});

document.getElementById('btn-reset').addEventListener('click', resetSearchFilter);
btnPrev.addEventListener('click', () => {
  if (currentPage > 1) {
    currentPage--;
    loadCatalogAsync();
  }
});
btnNext.addEventListener('click', () => {
  currentPage++;
  loadCatalogAsync();
});

document.addEventListener('DOMContentLoaded', async () => {
  applyRoleUI();
  searchInputEl.value = currentSearch;
  perPageSelectEl.value = String(perPage);
  await loadCatalogAsync();
  await populateCategoryOptions();
});