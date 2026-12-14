// import { getAccessToken, clearAuthSession } from './auth_storage.js';

// const API_BASE_URL = 'http://127.0.0.1:5000/api/v1';

// const getAuthHeaders = (includeJson = false) => {
//   const headers = { 'Accept': 'application/json' };
//   if (includeJson) {
//     headers['Content-Type'] = 'application/json';
//   }
//   const token = getAccessToken();
//   if (token) {
//     headers['Authorization'] = `Bearer ${token}`;
//   }
//   return headers;
// };

// const handleUnauthorized = (status) => {
//   if (status === 401) {
//     clearAuthSession();
//     window.location.href = 'login.html';
//   }
// };

// // AUTH: Login dengan Email & Password
// export const loginUser = async (email, password) => {
//   const response = await fetch(`${API_BASE_URL}/auth/login`, {
//     method: 'POST',
//     headers: {
//       'Content-Type': 'application/json',
//       'Accept': 'application/json'
//     },
//     body: JSON.stringify({ email, password })
//   });

//   const result = await response.json();
//   if (!response.ok) {
//     throw new Error(result.message || `Login gagal (Status: ${response.status})`);
//   }
//   return result;
// };

// // AUTH: Register Akun Baru
// export const registerUser = async (payload) => {
//   const response = await fetch(`${API_BASE_URL}/auth/register`, {
//     method: 'POST',
//     headers: {
//       'Content-Type': 'application/json',
//       'Accept': 'application/json'
//     },
//     body: JSON.stringify(payload)
//   });

//   const result = await response.json();
//   if (!response.ok) {
//     const detail = result.errors ? Object.values(result.errors).flat().join(', ') : result.message;
//     throw new Error(detail || `Registrasi gagal (Status: ${response.status})`);
//   }
//   return result;
// };

// // 1. HTTP GET (Pagination & Search Server-Side)
// export const fetchPaginatedProducts = async (page = 1, perPage = 5, search = '') => {
//   const params = new URLSearchParams({
//     page: page,
//     per_page: perPage,
//     search: search.trim()
//   });

//   const response = await fetch(`${API_BASE_URL}/advanced/products?${params.toString()}`, {
//     method: 'GET',
//     headers: getAuthHeaders(false)
//   });

//   handleUnauthorized(response.status);

//   if (!response.ok) {
//     const errData = await response.json().catch(() => ({}));
//     throw new Error(errData.message || `HTTP Error! Status: ${response.status}`);
//   }

//   return await response.json();
// };

// // 2. HTTP POST (Transaksi Atomik Multi-Tabel 1:N - Admin Only)
// export const createProductTransaction = async (transactionPayload) => {
//   const response = await fetch(`${API_BASE_URL}/advanced/products/transaction-demo`, {
//     method: 'POST',
//     headers: getAuthHeaders(true),
//     body: JSON.stringify(transactionPayload)
//   });

//   handleUnauthorized(response.status);
//   const result = await response.json();

//   if (!response.ok) {
//     throw new Error(result.message || `Gagal menyimpan transaksi (Status: ${response.status})`);
//   }

//   return result;
// };

// // 3. HTTP DELETE (Hapus Produk Berdasarkan ID - Admin Only)
// export const deleteProductById = async (productId) => {
//   const response = await fetch(`${API_BASE_URL}/advanced/products/${productId}`, {
//     method: 'DELETE',
//     headers: getAuthHeaders(false)
//   });

//   handleUnauthorized(response.status);
//   const result = await response.json();

//   if (!response.ok) {
//     throw new Error(result.message || `Gagal menghapus produk (Status: ${response.status})`);
//   }

//   return result;
// };


import { getAccessToken, clearAuthSession } from './auth_storage.js';

const API_BASE_URL = 'http://127.0.0.1:5000/api/v1';

const getAuthHeaders = (includeJson = false) => {
  const headers = { 'Accept': 'application/json' };
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getAccessToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

const handleUnauthorized = (status) => {
  if (status === 401) {
    clearAuthSession();
    window.location.href = './login.html';
    throw new Error('Sesi telah berakhir. Mengalihkan ke halaman login...');
  }
};

// Wrapper fetch terautentikasi dengan penanganan 401 terpusat
const authFetch = async (url, options = {}) => {
  const includeJson = Boolean(options.body && typeof options.body === 'string');
  const headers = {
    ...getAuthHeaders(includeJson),
    ...(options.headers || {})
  };

  const response = await fetch(url, {
    ...options,
    headers
  });

  handleUnauthorized(response.status);
  return response;
};

// AUTH: Login dengan Email & Password
export const loginUser = async (email, password) => {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({ email, password })
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.message || `Login gagal (Status: ${response.status})`);
  }
  return result;
};

// AUTH: Register Akun Baru
export const registerUser = async (payload) => {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const result = await response.json();
  if (!response.ok) {
    const detail = result.errors ? Object.values(result.errors).flat().join(', ') : result.message;
    throw new Error(detail || `Registrasi gagal (Status: ${response.status})`);
  }
  return result;
};

// 1. HTTP GET (Pagination & Search Server-Side)
export const fetchPaginatedProducts = async (page = 1, perPage = 5, search = '') => {
  const params = new URLSearchParams({
    page: page,
    per_page: perPage,
    search: search.trim()
  });

  const response = await authFetch(`${API_BASE_URL}/advanced/products?${params.toString()}`, {
    method: 'GET'
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `HTTP Error! Status: ${response.status}`);
  }

  return await response.json();
};

// 2. HTTP POST (Transaksi Atomik Multi-Tabel 1:N - Admin Only)
export const createProductTransaction = async (transactionPayload) => {
  const response = await authFetch(`${API_BASE_URL}/advanced/products/transaction-demo`, {
    method: 'POST',
    body: JSON.stringify(transactionPayload)
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || `Gagal menyimpan transaksi (Status: ${response.status})`);
  }

  return result;
};

// 3. HTTP PUT (Update Produk Berdasarkan ID - Admin Only)
export const updateProductTransaction = async (productId, transactionPayload) => {
  const response = await authFetch(`${API_BASE_URL}/advanced/products/${productId}`, {
    method: 'PUT',
    body: JSON.stringify(transactionPayload)
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || `Gagal memperbarui produk (Status: ${response.status})`);
  }

  return result;
};

// 4. HTTP DELETE (Hapus Produk Berdasarkan ID - Admin Only)
export const deleteProductById = async (productId) => {
  const response = await authFetch(`${API_BASE_URL}/advanced/products/${productId}`, {
    method: 'DELETE'
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || `Gagal menghapus produk (Status: ${response.status})`);
  }

  return result;
};