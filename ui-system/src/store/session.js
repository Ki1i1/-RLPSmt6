import axios from 'axios'

export const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
const tokenKey = 'sensornodes:jwt:' + baseURL
export const cacheKey = 'sensornodes:dashboard:v2:' + baseURL

export function tokenExpiry(token) {
  try {
    return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000
  } catch { return 0 }
}

export function currentToken() {
  const token = localStorage.getItem(tokenKey)
  return tokenExpiry(token) > Date.now() ? token : null
}

export function subscribe(handler) {
  window.addEventListener('storage', handler)
  window.addEventListener('session-change', handler)
  return () => {
    window.removeEventListener('storage', handler)
    window.removeEventListener('session-change', handler)
  }
}

export function logout() {
  localStorage.removeItem(cacheKey)
  localStorage.removeItem(tokenKey)
  window.dispatchEvent(new Event('session-change'))
}

export async function login(username, password) {
  const { data } = await axios.post(baseURL + '/auth/login', { username, password }, { timeout: 8000 })
  if (!(tokenExpiry(data.access_token) > Date.now())) throw new Error('Token tidak valid')
  localStorage.removeItem(cacheKey)
  localStorage.setItem(tokenKey, data.access_token)
  window.dispatchEvent(new Event('session-change'))
}
