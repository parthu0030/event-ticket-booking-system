import * as preferenceService from '../services/preference.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

// The owner is always req.user (loaded from the session by authenticate), never an id
// taken from the URL or the body.
export async function getMyPreferences(req, res) {
  const preferences = await preferenceService.getPreferences(req.user.id);
  sendSuccess(res, { message: 'Preferences retrieved', data: preferences });
}

export async function saveMyPreferences(req, res) {
  const preferences = await preferenceService.savePreferences(req.user.id, req.validated.body);
  sendSuccess(res, { message: 'Preferences saved', data: preferences });
}

export async function resetMyPreferences(req, res) {
  const preferences = await preferenceService.resetPreferences(req.user.id);
  sendSuccess(res, { message: 'Preferences reset', data: preferences });
}
