// Modul Komponen Antarmuka: Loading State, Empty State, dan Error State

export const renderLoadingState = (tbodyElement, colspan = 5) => {
  tbodyElement.innerHTML = `
    <tr>
      <td colspan="${colspan}">
        <div class="state-box loading-state">
          <div class="spinner"></div>
          <p><strong>Memuat data dari server STIKOM...</strong></p>
          <small>Menghubungi REST API Backend (Port 5000)</small>
        </div>
      </td>
    </tr>
  `;
};

export const renderEmptyState = (tbodyElement, searchQuery = '', onResetCallback = null, colspan = 5) => {
  const pesan = searchQuery
    ? `Tidak ditemukan produk dengan kata kunci "<strong>${searchQuery}</strong>".`
    : 'Belum ada data produk yang tersimpan di dalam katalog.';

  tbodyElement.innerHTML = `
    <tr>
      <td colspan="${colspan}">
        <div class="state-box empty-state">
          <div class="state-icon">📭</div>
          <p class="state-title">Katalog Kosong (Empty State)</p>
          <p class="state-desc">${pesan}</p>
          ${searchQuery ? '<button type="button" id="btn-empty-reset" class="btn-secondary">Reset Pencarian</button>' : ''}
        </div>
      </td>
    </tr>
  `;

  if (searchQuery && typeof onResetCallback === 'function') {
    document.getElementById('btn-empty-reset')?.addEventListener('click', onResetCallback);
  }
};

export const renderErrorState = (tbodyElement, errorMessage, onRetryCallback, colspan = 5) => {
  tbodyElement.innerHTML = `
    <tr>
      <td colspan="${colspan}">
        <div class="state-box error-state">
          <div class="state-icon">⚠️</div>
          <p class="state-title">Gagal Mengambil Data dari Server!</p>
          <p class="state-desc">${errorMessage}</p>
          <button type="button" id="btn-retry-fetch" class="btn-retry">🔄 Coba Lagi (Retry)</button>
        </div>
      </td>
    </tr>
  `;

  // Mendaftarkan event listener secara aman di dalam ES Module (tanpa inline onclick)
  const retryBtn = document.getElementById('btn-retry-fetch');
  if (retryBtn && typeof onRetryCallback === 'function') {
    retryBtn.addEventListener('click', onRetryCallback);
  }
};