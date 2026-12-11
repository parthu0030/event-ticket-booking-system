export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const apiMessage = error?.response?.data?.message;
  if (apiMessage) return apiMessage;
  if (error?.code === 'ECONNABORTED') return 'The request took too long. Please try again.';
  if (error?.request && !error.response) {
    return 'We could not reach Gather right now. Check your connection and try again.';
  }
  return fallback;
}

// Maps the API's validation errors ([{ field, message }]) to { field: message }.
export function getFieldErrors(error) {
  const fieldErrors = {};
  for (const { field, message } of error?.response?.data?.errors ?? []) {
    if (field && !fieldErrors[field]) fieldErrors[field] = message;
  }
  return fieldErrors;
}
