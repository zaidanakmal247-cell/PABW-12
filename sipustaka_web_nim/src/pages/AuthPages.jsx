import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest } from '../api/client'
import { useAuth } from '../context/AuthContext'

function AuthForm({ register = false }) {
  const navigate = useNavigate()
  const { saveSession } = useAuth()
  const [form, setForm] = useState({
    name: '', email: '', password: '', password_confirmation: '',
  })
  const [error, setError] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setErrors({})
    setLoading(true)
    try {
      const payload = await apiRequest(register ? '/register' : '/login', {
        method: 'POST',
        body: JSON.stringify(form),
      })
      saveSession(payload)
      navigate('/books')
    } catch (err) {
      setError(err.message)
      setErrors(err.errors)
    } finally {
      setLoading(false)
    }
  }

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value })
  const fieldError = (name) => errors[name]?.[0]

  return (
    <div className="mx-auto mt-16 max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="mb-6 text-2xl font-bold">{register ? 'Registrasi' : 'Masuk ke SiPustaka'}</h1>
      {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        {register && (
          <label className="block text-sm font-medium">Nama
            <input name="name" value={form.name} onChange={update} className="mt-1 w-full rounded-lg border px-3 py-2" />
            {fieldError('name') && <span className="mt-1 block text-xs text-red-600">{fieldError('name')}</span>}
          </label>
        )}
        <label className="block text-sm font-medium">Email
          <input name="email" type="email" value={form.email} onChange={update} className="mt-1 w-full rounded-lg border px-3 py-2" />
          {fieldError('email') && <span className="mt-1 block text-xs text-red-600">{fieldError('email')}</span>}
        </label>
        <label className="block text-sm font-medium">Password
          <input name="password" type="password" value={form.password} onChange={update} className="mt-1 w-full rounded-lg border px-3 py-2" />
          {fieldError('password') && <span className="mt-1 block text-xs text-red-600">{fieldError('password')}</span>}
        </label>
        {register && (
          <label className="block text-sm font-medium">Konfirmasi Password
            <input name="password_confirmation" type="password" value={form.password_confirmation} onChange={update} className="mt-1 w-full rounded-lg border px-3 py-2" />
          </label>
        )}
        <button disabled={loading} className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white disabled:opacity-60">
          {loading ? 'Memproses...' : register ? 'Daftar' : 'Login'}
        </button>
      </form>
      <p className="mt-5 text-center text-sm">
        {register ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
        <Link className="font-semibold text-indigo-700" to={register ? '/login' : '/register'}>
          {register ? 'Login' : 'Daftar'}
        </Link>
      </p>
    </div>
  )
}

export function LoginPage() { return <AuthForm /> }
export function RegisterPage() { return <AuthForm register /> }
