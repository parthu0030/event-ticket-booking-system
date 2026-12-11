import { Router } from 'express';
import * as preferenceController from '../controllers/preference.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { preferencesSchema } from '../validators/preference.validator.js';

const router = Router();

// Gather Match preferences of the signed-in user. There is deliberately no /users/:id
// route: "me" is the only user these endpoints can address.
router.get('/me/preferences', authenticate, preferenceController.getMyPreferences);
router.put('/me/preferences', authenticate, validate({ body: preferencesSchema }), preferenceController.saveMyPreferences);
router.delete('/me/preferences', authenticate, preferenceController.resetMyPreferences);

export default router;
