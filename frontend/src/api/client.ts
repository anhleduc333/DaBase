// ==========================================
// DABASE - API CLIENT
// ==========================================

const API_BASE_URL = '/api/v1'

const REQUEST_TIMEOUT = 10000

export class ApiError extends Error {
  status: number
  data: unknown

  constructor(status: number, data: unknown) {
    super(`API request failed: ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

async function request<T>(
  endpoint: string,
  body?: object,
  token?: string,
): Promise<T> {
  const controller = new AbortController()

  const timeout = setTimeout(() => {
    controller.abort()
  }, REQUEST_TIMEOUT)

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: body ? 'POST' : 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      body: body ? JSON.stringify(body) : undefined,
      headers: {
        Accept: 'application/json',
        ...(token
          ? { 'Content-Type': 'application/json', 'X-CSRFToken': token }
          : {}),
      },
      signal: controller.signal,
    })

    if (response.status === 204) return undefined as T

    const contentType = response.headers.get('content-type') ?? ''

    const data: unknown = contentType.includes('application/json')
      ? await response.json()
      : null

    if (!response.ok) {
      throw new ApiError(response.status, data)
    }

    if (!contentType.includes('application/json')) {
      throw new Error('Expected a JSON response')
    }

    return data as T
  } finally {
    clearTimeout(timeout)
  }
}

export function apiGet<T>(endpoint: string) {
  return request<T>(endpoint)
}

export async function apiPost<T>(endpoint: string, body: object) {
  const { csrf_token } = await apiGet<{ csrf_token: string }>('/auth/csrf/')
  return request<T>(endpoint, body, csrf_token)
}
