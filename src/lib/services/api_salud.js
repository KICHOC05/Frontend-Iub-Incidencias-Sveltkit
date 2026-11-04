import { apiRequest } from './api.js';

export const getWelcome = () => apiRequest('/');
export const getApiHealth = () => apiRequest('/health');
export const getDatabaseHealth = () => apiRequest('/health/database');
