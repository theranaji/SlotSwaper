import axios from 'axios';
import { User, Event, SwapRequest } from '../types';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  signup: (name: string, email: string, password: string) =>
    api.post('/auth/signup', { name, email, password }),
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
};

export const eventsAPI = {
  getEvents: () => api.get<Event[]>('/events'),
  createEvent: (title: string, startTime: string, endTime: string) =>
    api.post<Event>('/events', { title, startTime, endTime }),
  updateEvent: (id: number, data: Partial<Event>) =>
    api.put<Event>(`/events/${id}`, data),
};

export const swapsAPI = {
  getSwappableSlots: () => api.get<Event[]>('/swappable-slots'),
  requestSwap: (mySlotId: number, theirSlotId: number) =>
    api.post('/swap-request', { mySlotId, theirSlotId }),
  respondToSwap: (requestId: number, accepted: boolean) =>
    api.post(`/swap-response/${requestId}`, { accepted }),
  getSwapRequests: () => api.get<{ incoming: SwapRequest[], outgoing: SwapRequest[] }>('/requests'),
};

export default api;