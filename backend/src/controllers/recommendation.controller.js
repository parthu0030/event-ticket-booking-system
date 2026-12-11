import * as recommendationService from '../services/recommendation.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getRecommendations(req, res) {
  const result = await recommendationService.getRecommendations(req.user.id);
  sendSuccess(res, { message: 'Recommendations retrieved', data: result });
}
