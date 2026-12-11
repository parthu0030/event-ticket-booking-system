import * as authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function register(req, res) {
  const result = await authService.register(req.validated.body);
  sendSuccess(res, { statusCode: 201, message: 'Account created', data: result });
}

export async function login(req, res) {
  const result = await authService.login(req.validated.body);
  sendSuccess(res, { message: 'Logged in', data: result });
}

export function getCurrentUser(req, res) {
  sendSuccess(res, { message: 'Current user', data: req.user });
}
