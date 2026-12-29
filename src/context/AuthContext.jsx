import { createContext, useContext, useEffect, useState } from 'react'
import api from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // loading = true selama kita mengecek token yang tersimpan ke /api/me
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')))
  // sessionError = token masih tersimpan, tetapi server belum bisa memeriksanya
  const [sessionError, setSessionError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // Saat aplikasi pertama dibuka: jika ada token, ambil data user
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) return

    api
      .get('/me')
      .then((res) => setUser(res.data.data))
      .catch((error) => {
        // Pengguna sudah masuk ulang selagi permintaan ini berjalan
        if (localStorage.getItem('token') !== token) return
        // Hanya 401 yang berarti token tidak valid. Gangguan jaringan atau server
        // tidak boleh membuat pengguna keluar dari akunnya.
        if (error.response?.status === 401) localStorage.removeItem('token')
        else setSessionError(true)
      })
      .finally(() => setLoading(false))
  }, [attempt])

  function retrySession() {
    setSessionError(false)
    setLoading(true)
    setAttempt((value) => value + 1)
  }

  function startSession({ token, data }) {
    localStorage.setItem('token', token)
    setSessionError(false)
    setUser(data)
    return data
  }

  async function login(email, password) {
    const res = await api.post('/login', { email, password })
    return startSession(res.data)
  }

  async function register(form) {
    const res = await api.post('/register', form)
    return startSession(res.data)
  }

  async function updateProfile(changes) {
    const { data } = await api.patch('/me', changes)
    setUser(data.data)
  }

  async function logout() {
    try {
      await api.post('/logout')
    } finally {
      localStorage.removeItem('token')
      setUser(null)
    }
  }

  // React 19: context bisa langsung dipakai sebagai provider
  // (versi lama: <AuthContext.Provider value={...}>)
  return (
    <AuthContext value={{ user, loading, sessionError, retrySession, login, register, updateProfile, logout }}>
      {children}
    </AuthContext>
  )
}

// Hook agar komponen cukup menulis: const { user } = useAuth()
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
