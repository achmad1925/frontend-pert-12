import {
  fetchPaginatedProducts,
  createProductTransaction,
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

const tbodyEl = document.getElementById('product-tbody');
const formEl = document.getElementById('transaction-form');
const searchInputEl = document.getElementById('search-input');
const perPageSelectEl = document.getElementById('per-page-select');
const btnSubmitEl = document.getElementById('btn-submit');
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
        ? `<td><button type="button" class="btn-del" data-id="${item.id}">Hapus</button></td>`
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

    btnSubmitEl.disabled = true;
    btnSubmitEl.textContent = 'Menyimpan...';

    const payload = {
      category_name: formFields.catInput.value.trim(),
      product_name: formFields.prodInput.value.trim(),
      price: Number(formFields.priceInput.value)
    };

    try {
      const res = await createProductTransaction(payload);
      feedbackEl.style.color = '#15803d';
      feedbackEl.textContent = `✔ ${res.message} (ID #${res.data.id})`;
      formEl.reset();
      currentPage = 1;
      await loadCatalogAsync();
    } catch (err) {
      feedbackEl.style.color = '#b91c1c';
      feedbackEl.textContent = `✖ Gagal: ${err.message}`;
    } finally {
      btnSubmitEl.disabled = false;
      btnSubmitEl.textContent = 'Simpan Transaksi (POST)';
    }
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
  if (!isAdmin || !event.target.classList.contains('btn-del')) return;
  const id = event.target.getAttribute('data-id');
  if (!confirm(`Hapus produk ID #${id}?`)) return;
  try {
    await deleteProductById(id);
    await loadCatalogAsync();
  } catch (err) {
    alert(`Gagal menghapus: ${err.message}`);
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

document.addEventListener('DOMContentLoaded', () => {
  applyRoleUI();
  searchInputEl.value = currentSearch;
  perPageSelectEl.value = String(perPage);
  loadCatalogAsync();
});
