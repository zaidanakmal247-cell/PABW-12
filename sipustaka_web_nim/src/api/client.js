export class ApiError extends Error {
  constructor(message, status = 0, errors = {}) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('sipustaka_token')
  const headers = new Headers(options.headers || {})
  headers.set('Accept', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  let response
  try {
    response = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
      ...options,
      headers,
    })
  } catch {
    throw new ApiError('Server tidak dapat dijangkau. Pastikan Laravel SiPustaka aktif.', 0)
  }

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : {}

  if (!response.ok) {
    if (response.status === 401) localStorage.removeItem('sipustaka_token')
    const messages = {
      401: 'Sesi tidak valid atau Anda belum login.',
      403: payload.message || 'Anda tidak memiliki hak akses untuk tindakan ini.',
      404: payload.message || 'Data tidak ditemukan.',
      409: payload.message || 'Data mengalami konflik.',
      422: payload.message || 'Data yang dikirim tidak valid.',
    }
    throw new ApiError(messages[response.status] || payload.message || 'Terjadi kesalahan pada server.', response.status, payload.errors || {})
  }

  return payload
}
