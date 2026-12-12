import { createContext, useContext, useEffect, useState } from 'react'
import { apiRequest } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('sipustaka_token')
    if (!token) {
      setLoading(false)
      return
    }
    apiRequest('/auth/me')
      .then((payload) => setUser(payload.data.user))
      .catch(() => {
        localStorage.removeItem('sipustaka_token')
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const saveSession = (payload) => {
    localStorage.setItem('sipustaka_token', payload.data.token)
    setUser(payload.data.user)
  }

  const logout = async () => {
    try {
      await apiRequest('/logout', { method: 'POST', body: JSON.stringify({}) })
    } finally {
      localStorage.removeItem('sipustaka_token')
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, saveSession, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
