/**
 * API Client
 * Handles all API requests to the backend server
 */

import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Authentication API
 */
export const authAPI = {
  login: async (username, password) => {
    const response = await apiClient.post('/auth/login', { username, password });
    return response.data;
  },

  register: async (username, email, password) => {
    const response = await apiClient.post('/auth/register', { username, email, password });
    return response.data;
  },

  getProfile: async () => {
    const response = await apiClient.get('/auth/profile');
    return response.data;
  },
};

/**
 * Anime API
 */
export const animeAPI = {
  getAll: async (params = {}) => {
    const response = await apiClient.get('/anime', { params });
    return response.data;
  },

  getTop: async (limit = 10) => {
    const response = await apiClient.get('/anime/top', { params: { limit } });
    return response.data;
  },

  getBySlug: async (slug) => {
    const response = await apiClient.get(`/anime/${slug}`);
    return response.data;
  },

  getSimilar: async (slug, limit = 5) => {
    const response = await apiClient.get(`/anime/${slug}/similar`, { params: { limit } });
    return response.data;
  },

  search: async (query, limit = 10) => {
    const response = await apiClient.get('/anime/search', { params: { q: query, limit } });
    return response.data;
  },
};

/**
 * Ratings API
 */
export const ratingsAPI = {
  submitRating: async (animeId, rating) => {
    const response = await apiClient.post('/ratings', { animeId, rating });
    return response.data;
  },

  getUserRatings: async () => {
    const response = await apiClient.get('/ratings/user');
    return response.data;
  },

  getAnimeRatings: async (animeId, params = {}) => {
    const response = await apiClient.get(`/ratings/anime/${animeId}`, { params });
    return response.data;
  },

  deleteRating: async (animeId) => {
    const response = await apiClient.delete(`/ratings/${animeId}`);
    return response.data;
  },
};

/**
 * Recommendations API
 */
export const recommendationsAPI = {
  getRecommendations: async (limit = 10) => {
    const response = await apiClient.get('/recommendations', { params: { limit } });
    return response.data;
  },

  getForAnime: async (animeId, limit = 10) => {
    const response = await apiClient.get(`/recommendations/for-anime/${animeId}`, { params: { limit } });
    return response.data;
  },

  refreshModel: async () => {
    const response = await apiClient.post('/recommendations/refresh');
    return response.data;
  },
};

export default apiClient;
