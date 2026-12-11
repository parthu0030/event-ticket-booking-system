// Every successful response shares this shape: { success, message, data }.
export function sendSuccess(res, { statusCode = 200, message, data }) {
  return res.status(statusCode).json({ success: true, message, data });
}
