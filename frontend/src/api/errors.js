export function getApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data
  if (data?.fieldErrors) {
    const firstFieldError = Object.values(data.fieldErrors).find(Boolean)
    if (firstFieldError) return firstFieldError
  }
  return data?.message || fallback
}

export function getFieldErrors(error) {
  return error?.response?.data?.fieldErrors || {}
}
