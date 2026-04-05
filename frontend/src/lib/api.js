import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || '/api'
});

export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
};

export const getProducts = (params) => api.get('/products/filter', { params });
export const searchProducts = (q, params = {}) => api.get('/products/search', { params: { q, ...params } });
export const getSearchSuggestions = (q, params = {}) =>
  api.get('/products/suggest', { params: { q, ...params } });
export const getTopProducts = (params) => api.get('/products/top', { params });
export const getTopRated = (params) => api.get('/products/top-rated', { params });
export const getProductById = (id) => api.get(`/products/${id}`);
export const getLowStock = (params) => api.get('/products/low-stock', { params });
export const getBrandStats = (params) => api.get('/products/stats/brands', { params });
export const getRevenueStats = (params) => api.get('/products/stats/revenue', { params });
export const getPriceVolatility = (params) => api.get('/products/stats/price-volatility', { params });

export const addProduct = (payload) => api.post('/products/add', payload);
export const updateProduct = (id, payload) => api.put(`/products/${id}`, payload);
export const deleteProduct = (id) => api.delete(`/products/${id}`);

export const checkout = (payload) => api.post('/products/checkout', payload);

export const login = (payload) => api.post('/auth/login', payload);
export const register = (payload) => api.post('/auth/register', payload);

export default api;
