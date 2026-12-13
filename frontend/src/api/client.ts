import type { ApiErrorBody, FieldError } from '../types/api'

export class ApiError extends Error {
  status: number
  code: string
  details: FieldError[]

  constructor(
    status: number,
    code: string,
    message: string,
    details: FieldError[] = [],
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

let sessionExpiredHandler: (() => void) | null = null

export function setSessionExpiredHandler(handler: (() => void) | null): void {
  sessionExpiredHandler = handler
}

export type ApiRequestOptions = {
  method?: string
  body?: unknown
  token?: string
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null || !('error' in value)) {
    return false
  }
  const error = (value as { error: unknown }).error
  return (
    typeof error === 'object' &&
    error !== null &&
    typeof (error as { code?: unknown }).code === 'string' &&
    typeof (error as { message?: unknown }).message === 'string'
  )
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  try {
    const data: unknown = await response.json()
    if (isApiErrorBody(data)) {
      return new ApiError(
        response.status,
        data.error.code,
        data.error.message,
        data.error.details ?? [],
      )
    }
  } catch {
    // Non-JSON error body falls through to generic error
  }
  return new ApiError(response.status, 'UNKNOWN_ERROR', 'Something went wrong')
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, token } = options
  const headers: Record<string, string> = {}

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server')
  }

  if (!response.ok) {
    const error = await parseErrorResponse(response)
    if (response.status === 401 && token) {
      sessionExpiredHandler?.()
    }
    throw error
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}
