import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('lk_token') : null;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('lk_token');
      window.location.href = '/auth/login';
    }
    return Promise.reject(err);
  },
);

export default api;

// Auth
export const sendOtp = (phone: string) =>
  api.post('/api/v1/auth/send-otp', { phone });

export const verifyOtp = (phone: string, otp: string) =>
  api.post('/api/v1/auth/verify-otp', { phone, otp });

export const registerProfile = (data: { name: string; roles?: string[] }) =>
  api.post('/api/v1/auth/register', data);

// Categories
export const getCategories = () => api.get('/api/v1/categories');

// Workers
export const getNearbyWorkers = (lat: number, lng: number, category: string) =>
  api.get('/api/v1/workers/nearby', { params: { lat, lng, category } });

export const updateWorkerLocation = (lat: number, lng: number) =>
  api.patch('/api/v1/workers/location', { lat, lng });

export const setWorkerAvailability = (isOnline: boolean) =>
  api.patch('/api/v1/workers/availability', { isOnline });

// Orders
export const createOrder = (data: {
  categoryId: string;
  address: string;
  lat: number;
  lng: number;
  description?: string;
}) => api.post('/api/v1/orders', data);

export const getOrder = (id: string) => api.get(`/api/v1/orders/${id}`);
export const getMyOrders = () => api.get('/api/v1/orders/my');
export const acceptOrder = (id: string) =>
  api.patch(`/api/v1/orders/${id}/accept`);

// Places (proxied)
export const getDirections = (
  oLat: number,
  oLng: number,
  dLat: number,
  dLng: number,
) =>
  api.get('/api/v1/places/directions', {
    params: { originLat: oLat, originLng: oLng, destLat: dLat, destLng: dLng },
  });
