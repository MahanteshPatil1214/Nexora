export function getApiError(error, fallback = 'Something went wrong. Please try again.') {
  const response = error?.response
  if (!response) {
    if (error?.code === 'ECONNABORTED') {
      return 'The server took too long to respond. Please try again.'
    }
    return 'Unable to reach the server. Check your connection and try again.'
  }
  const data = response.data
  if (data?.fieldErrors) {
    const firstFieldError = Object.values(data.fieldErrors).find(Boolean)
    if (firstFieldError) return firstFieldError
  }
  if (response.status === 413) {
    return data?.message || 'The file is too large. The maximum size is 5 MB.'
  }
  if (response.status === 403) {
    return data?.message || 'You do not have permission to perform this action.'
  }
  if (response.status >= 500) {
    return data?.message || 'The server ran into a problem. Please try again.'
  }
  return data?.message || fallback
}

export function getFieldErrors(error) {
  return error?.response?.data?.fieldErrors || {}
}
