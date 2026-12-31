import { useEffect, useState, useSyncExternalStore } from 'react'
import { currentToken, login, logout, subscribe, tokenExpiry } from './store/session'

export default function AuthGate({ children }) {
  const token = useSyncExternalStore(subscribe, currentToken)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!token) return
    const timer = setTimeout(() => { if (!currentToken()) logout() }, Math.max(0, tokenExpiry(token) - Date.now()))
    return () => clearTimeout(timer)
  }, [token])

  async function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await login(fields.get('username'), fields.get('password'))
    } catch (e) {
      setError(e.response?.status === 401 ? 'Username atau password salah.' : 'Login gagal. Periksa koneksi ke server.')
    } finally {
      setBusy(false)
    }
  }

  if (token) return <div key={token}><div className="flex justify-end bg-white px-5 py-2"><button onClick={logout}>Keluar</button></div>{children}</div>
  return <main className="grid min-h-screen place-items-center bg-tech-bg p-5">
    <form onSubmit={submit} className="grid w-full max-w-sm gap-4 rounded-xl border bg-white p-6">
      <h1 className="text-xl font-bold">Masuk ke SensorNodes</h1>
      <label>Username<input name="username" autoComplete="username" required className="block w-full rounded border p-2" /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required className="block w-full rounded border p-2" /></label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className="rounded bg-slate-900 p-2 text-white">{busy ? 'Memeriksa…' : 'Masuk'}</button>
    </form>
  </main>
}
