import { apiRequest } from './api.js';

/**
 * @typedef {import('../types/powerbi.types.js').PowerBiEmbedConfig} PowerBiEmbedConfig
 */

/** @param {AbortSignal} [signal] @returns {Promise<PowerBiEmbedConfig>} */
export function getPowerBiEmbedConfig(signal) {
	return apiRequest('/api/v1/powerbi/embed-config', { auth: true, signal });
}
