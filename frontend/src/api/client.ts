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

export async function apiGet<T>(
  endpoint: string,
): Promise<T> {
  const controller = new AbortController()

  const timeout = setTimeout(() => {
    controller.abort()
  }, REQUEST_TIMEOUT)

  try {
    const response = await fetch(
      `${API_BASE_URL}${endpoint}`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        signal: controller.signal,
      },
    )

    const contentType =
      response.headers.get('content-type') ?? ''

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