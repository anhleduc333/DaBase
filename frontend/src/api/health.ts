// ==========================================
// DABASE - HEALTH CHECK API
// ==========================================

import { apiGet, ApiError } from './client'

// System status
export type HealthStatus = 'healthy' | 'unhealthy'

// Service status
export type ServiceStatus = 'online' | 'offline'

// Health check response
export interface HealthResponse {
  project: string
  status: HealthStatus
  services: {
    backend: ServiceStatus
    database: ServiceStatus
  }
  timestamp: string
}

// Validate API response
function isHealthResponse(
  data: unknown,
): data is HealthResponse {
  if (typeof data !== 'object' || data === null) {
    return false
  }

  const response = data as Partial<HealthResponse>

  return (
    response.project === 'DaBase' &&
    (response.status === 'healthy' ||
      response.status === 'unhealthy') &&
    (response.services?.backend === 'online' ||
      response.services?.backend === 'offline') &&
    (response.services?.database === 'online' ||
      response.services?.database === 'offline') &&
    typeof response.timestamp === 'string' &&
    !Number.isNaN(Date.parse(response.timestamp))
  )
}

// Get system health
export async function getHealth(): Promise<HealthResponse> {
  try {
    const data = await apiGet<unknown>('/health/')

    if (!isHealthResponse(data)) {
      throw new Error('Invalid health check response')
    }

    return data
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 503 &&
      isHealthResponse(error.data)
    ) {
      return error.data
    }

    throw error
  }
}