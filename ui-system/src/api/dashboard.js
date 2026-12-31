import axios from 'axios'

import { baseURL, cacheKey, currentToken, logout } from '../store/session'
const api = axios.create({ baseURL, timeout: 8000 })
api.interceptors.request.use((config) => {
  const token = currentToken()
  if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})
api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && error.config.headers.Authorization === 'Bearer ' + currentToken()) logout()
  return Promise.reject(error)
})

function isDashboardSnapshot(snapshot) {
  return Array.isArray(snapshot?.sensors) && snapshot.sensors.every((sensor) => (
    typeof sensor?.id === 'string' &&
    typeof sensor.deviceName === 'string' &&
    Number.isFinite(sensor.reading?.current) &&
    typeof sensor.reading.unit === 'string' &&
    typeof sensor.reading.isOptimal === 'boolean'
  )) && typeof snapshot.light?.isOn === 'boolean' &&
    Number.isFinite(snapshot.light.brightness)
}

export async function fetchDashboard(signal) {
  const [sensorResponse, lightResponse] = await Promise.all([
    api.get('/sensor/web/analytics', { signal }),
    api.get('/light-control/web', { signal }),
  ])
  const snapshot = { sensors: sensorResponse.data, light: lightResponse.data }

  if (!isDashboardSnapshot(snapshot)) {
    throw new Error('Format data dashboard tidak sesuai kontrak BFF.')
  }

  return snapshot
}

export function readDashboardCache() {
  try {
    const snapshot = JSON.parse(localStorage.getItem(cacheKey))
    return isDashboardSnapshot(snapshot) ? snapshot : null
  } catch {
    return null
  }
}

export function writeDashboardCache(snapshot) {
  try {
    localStorage.setItem(cacheKey, JSON.stringify(snapshot))
  } catch {
    // Data tetap dapat ditampilkan ketika penyimpanan browser dibatasi.
  }
}
