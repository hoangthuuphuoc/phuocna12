/**
 * API client — wrapper cho fetch calls tới Flask backend.
 * Tự động gắn JWT token, xử lý 401 → auto-logout.
 */

import { forceLogout } from '../context/AuthContext';

const BASE = '/api';

function getToken() {
  return localStorage.getItem('te_token');
}

async function request(endpoint, options = {}) {
  const url = `${BASE}${endpoint}`;
  const token = getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  // Gắn JWT token nếu có
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  const res = await fetch(url, config);

  // Auto-logout khi token hết hạn
  if (res.status === 401) {
    forceLogout();
    throw new Error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.');
  }

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `Request thất bại: ${res.status}`);
  }
  return data;
}

// ---- Auth ----
export const login = (username, password) =>
  request('/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });

export const fetchMe = () => request('/me');

// ---- Dashboard ----
export const fetchDashboard = () => request('/dashboard');

// ---- Projects ----
export const fetchProjects = (page = 1, perPage = 20, search = '', status = '') => {
  const params = new URLSearchParams({ page, per_page: perPage });
  if (search) params.set('search', search);
  if (status) params.set('status', status);
  return request(`/projects?${params}`);
};

export const updateProjectStatus = (id, status) =>
  request(`/projects/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

export const deleteProject = (id) =>
  request(`/projects/${id}`, { method: 'DELETE' });

export const restoreProject = (id) =>
  request(`/projects/${id}/restore`, { method: 'POST' });

// ---- Estimation ----
export const submitEstimation = (input) =>
  request('/estimate', {
    method: 'POST',
    body: JSON.stringify(input),
  });

// ---- Save result ----
export const saveResult = (data) =>
  request('/save-result', {
    method: 'POST',
    body: JSON.stringify(data),
  });

// ---- Historical data ----
export const fetchHistoricalData = (params = {}) => {
  const search = new URLSearchParams();
  if (params.complexity) search.set('complexity', params.complexity);
  if (params.search) search.set('search', params.search);
  if (params.page) search.set('page', params.page);
  if (params.per_page) search.set('per_page', params.per_page);
  return request(`/historical-data?${search}`);
};

// ---- Upload data ----
export const uploadData = async (file) => {
  const token = getToken();
  const formData = new FormData();
  formData.append('file', file);

  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}/upload-data`, {
    method: 'POST',
    body: formData,
    headers,
  });

  if (res.status === 401) {
    forceLogout();
    throw new Error('Phiên đăng nhập hết hạn.');
  }

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Upload thất bại');
  return data;
};

// ---- GitHub Auto-fetch ----
export const fetchGithubData = ({ repo_url, token = '' }) =>
  request('/fetch-github', {
    method: 'POST',
    body: JSON.stringify({ repo_url, token }),
  });

export const fetchGithubDeepScan = ({ repo_url, token = '', max_files = 150 }) =>
  request('/scan-github-loc', {
    method: 'POST',
    body: JSON.stringify({ repo_url, token, max_files }),
  });

// ---- Parse Project File (Import Excel/CSV → ước lượng) ----
export const parseProjectFile = async (file) => {
  const token = getToken();
  const formData = new FormData();
  formData.append('file', file);

  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}/parse-project-file`, {
    method: 'POST',
    body: formData,
    headers,
  });

  if (res.status === 401) {
    forceLogout();
    throw new Error('Phiên đăng nhập hết hạn.');
  }

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Đọc file thất bại');
  return data;
};

// ---- AI Model ----
export const fetchModelInfo = () => request('/model-info');
export const retrainModel = () =>
  request('/retrain', { method: 'POST' });

// ---- Admin: User management ----
export const fetchUsers = () => request('/admin/users');

export const createUser = (userData) =>
  request('/admin/users', {
    method: 'POST',
    body: JSON.stringify(userData),
  });

export const deleteUser = (userId) =>
  request(`/admin/users/${userId}`, { method: 'DELETE' });
