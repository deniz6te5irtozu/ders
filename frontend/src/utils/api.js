import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API_BASE = `${BACKEND_URL}/api`;

export const api = {
  get: async (endpoint) => {
    const response = await axios.get(`${API_BASE}${endpoint}`);
    return response.data;
  },
  
  post: async (endpoint, data) => {
    const response = await axios.post(`${API_BASE}${endpoint}`, data);
    return response.data;
  },
  
  put: async (endpoint, data) => {
    const response = await axios.put(`${API_BASE}${endpoint}`, data);
    return response.data;
  },
  
  delete: async (endpoint) => {
    const response = await axios.delete(`${API_BASE}${endpoint}`);
    return response.data;
  },
  
  uploadFile: async (endpoint, formData) => {
    const response = await axios.post(`${API_BASE}${endpoint}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  }
};