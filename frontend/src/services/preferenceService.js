import { api, unwrap } from './api.js';

// Gather Match preferences of the signed-in user. The API only ever addresses "me": the
// session decides whose preferences these are.
const PATH = '/users/me/preferences';

export const getPreferences = () => api.get(PATH).then(unwrap);
export const savePreferences = (preferences) => api.put(PATH, preferences).then(unwrap);
export const resetPreferences = () => api.delete(PATH).then(unwrap);
