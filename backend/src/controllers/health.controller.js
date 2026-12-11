import { checkHealth } from '../services/health.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getHealth(req, res) {
  const health = await checkHealth();
  sendSuccess(res, { message: 'Service is healthy', data: health });
}
