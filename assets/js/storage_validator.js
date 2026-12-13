// Modul Pertemuan 12: Client-Side Validation, Web Storage (localStorage), & Debouncing

const STORAGE_KEYS = {
  LAST_SEARCH: 'stikom_katalog_last_search',
  PER_PAGE: 'stikom_katalog_per_page'
};

// 1. Fungsi Persistensi State ke localStorage (Aman dengan try-catch)
export const saveSearchPreference = (keyword) => {
  try {
    localStorage.setItem(STORAGE_KEYS.LAST_SEARCH, keyword.trim());
  } catch (err) {
    console.warn('[Storage Warning] Gagal menyimpan kata kunci pencarian:', err.message);
  }
};

export const loadSearchPreference = () => {
  try {
    return localStorage.getItem(STORAGE_KEYS.LAST_SEARCH) || '';
  } catch {
    return '';
  }
};

export const savePerPagePreference = (perPageValue) => {
  try {
    localStorage.setItem(STORAGE_KEYS.PER_PAGE, String(perPageValue));
  } catch (err) {
    console.warn('[Storage Warning] Gagal menyimpan preferensi paginasi:', err.message);
  }
};

export const loadPerPagePreference = (defaultLimit = 5) => {
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEYS.PER_PAGE));
    return [5, 10, 20].includes(saved) ? saved : defaultLimit;
  } catch {
    return defaultLimit;
  }
};

// 2. Helper Validasi Per Kolom Input
const setFieldValidity = (inputEl, errorEl, errorMessage) => {
  if (errorMessage) {
    inputEl.classList.add('input-invalid');
    inputEl.setAttribute('aria-invalid', 'true');
    errorEl.textContent = errorMessage;
    return false;
  }
  inputEl.classList.remove('input-invalid');
  inputEl.removeAttribute('aria-invalid');
  errorEl.textContent = '';
  return true;
};

// 3. Validasi Menyeluruh Formulir Transaksi Multi-Tabel
export const validateTransactionForm = (fields) => {
  const { catInput, prodInput, priceInput, catErr, prodErr, priceErr } = fields;

  const isCatValid = setFieldValidity(
    catInput,
    catErr,
    catInput.value.trim().length < 3
      ? 'Nama kategori wajib diisi minimal 3 karakter.'
      : ''
  );

  const isProdValid = setFieldValidity(
    prodInput,
    prodErr,
    prodInput.value.trim().length < 3
      ? 'Nama produk wajib diisi minimal 3 karakter.'
      : ''
  );

  const numericPrice = Number(priceInput.value);
  const isPriceValid = setFieldValidity(
    priceInput,
    priceErr,
    !priceInput.value || Number.isNaN(numericPrice) || numericPrice < 100
      ? 'Harga satuan wajib berupa angka minimal Rp 100.'
      : ''
  );

  // Arahkan fokus ke kolom pertama yang gagal validasi
  if (!isCatValid) catInput.focus();
  else if (!isProdValid) prodInput.focus();
  else if (!isPriceValid) priceInput.focus();

  return isCatValid && isProdValid && isPriceValid;
};

// 4. Higher-Order Function: Debounce Utility untuk Optimasi Live Search
export const debounce = (callbackFn, delayMs = 400) => {
  let timerId = null;
  return (...args) => {
    if (timerId) clearTimeout(timerId);
    timerId = setTimeout(() => {
      callbackFn(...args);
    }, delayMs);
  };
};