import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiRequest } from '../api/client'
import { useAuth } from '../context/AuthContext'

const apiUrl = import.meta.env.VITE_API_URL

export function BookList() {
  const [books, setBooks] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  useEffect(() => {
    apiRequest('/books').then((payload) => setBooks(payload.data)).catch((err) => setError(err.message)).finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="py-12 text-center">Memuat buku...</p>

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">Katalog Buku</h1>
        {user && <Link to="/books/new" className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white">Tambah Buku</Link>}
      </div>
      {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</div>}
      {books.length === 0 && <p className="rounded-xl border bg-white p-8 text-center text-slate-500">Belum ada buku.</p>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {books.map((book) => (
          <article key={book.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {book.cover_path
              ? <img src={`${apiUrl}/books/${book.id}/cover`} alt={book.judul} className="h-44 w-full object-cover" />
              : <div className="flex h-44 items-center justify-center bg-slate-100 text-slate-400">Tanpa sampul</div>}
            <div className="p-5">
              <h2 className="text-lg font-bold">{book.judul}</h2>
              <p className="text-sm text-slate-600">{book.penulis} · {book.tahun_terbit}</p>
              <p className="mt-2 text-sm">Stok: <strong>{book.stok}</strong></p>
              <Link to={`/books/${book.id}`} className="mt-4 inline-block font-semibold text-indigo-700">Lihat detail →</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

export function BookDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [book, setBook] = useState(null)
  const [error, setError] = useState('')
  const [today] = useState(() => new Date().toISOString().slice(0, 10))

  useEffect(() => {
    apiRequest(`/books/${id}`).then((payload) => setBook(payload.data)).catch((err) => setError(err.message))
  }, [id])

  const borrow = async () => {
    setError('')
    try {
      await apiRequest('/loans', {
        method: 'POST',
        body: JSON.stringify({ book_id: Number(id), tanggal_pinjam: today, status: 'Dipinjam' }),
      })
      navigate('/loans')
    } catch (err) {
      setError(err.errors ? Object.values(err.errors).flat().join(' ') : err.message)
    }
  }

  const remove = async () => {
    if (!window.confirm('Hapus buku ini?')) return
    try {
      await apiRequest(`/books/${id}`, { method: 'DELETE' })
      navigate('/books')
    } catch (err) { setError(err.message) }
  }

  if (!book && !error) return <p className="py-12 text-center">Memuat detail...</p>
  if (!book) return <div className="rounded-lg bg-red-50 p-4 text-red-700">{error}</div>

  return (
    <div className="grid gap-8 md:grid-cols-[300px_1fr]">
      {book.cover_path
        ? <img src={`${apiUrl}/books/${book.id}/cover`} alt={book.judul} className="h-80 w-full rounded-xl object-cover" />
        : <div className="flex h-80 items-center justify-center rounded-xl bg-slate-200 text-slate-500">Tanpa sampul</div>}
      <div>
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</div>}
        <h1 className="text-3xl font-bold">{book.judul}</h1>
        <dl className="mt-5 space-y-2 text-slate-700">
          <p><strong>Penulis:</strong> {book.penulis}</p>
          <p><strong>Penerbit:</strong> {book.penerbit}</p>
          <p><strong>Tahun Terbit:</strong> {book.tahun_terbit}</p>
          <p><strong>Stok:</strong> {book.stok}</p>
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          {user ? (
            <>
              <button onClick={borrow} disabled={book.stok < 1} className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white disabled:opacity-50">
                {book.stok < 1 ? 'Stok Habis' : 'Pinjam Buku'}
              </button>
              <Link to={`/books/${id}/edit`} className="rounded-lg border px-4 py-2 font-semibold">Ubah</Link>
              <button onClick={remove} className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white">Hapus</button>
            </>
          ) : <Link to="/login" className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white">Login untuk meminjam</Link>}
        </div>
      </div>
    </div>
  )
}

export function BookForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState({ judul: '', penulis: '', penerbit: '', tahun_terbit: '', stok: '' })
  const [cover, setCover] = useState(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!id) return
    apiRequest(`/books/${id}`).then((payload) => {
      const b = payload.data
      setForm({ judul: b.judul, penulis: b.penulis, penerbit: b.penerbit, tahun_terbit: b.tahun_terbit, stok: b.stok })
      if (b.cover_path) setPreview(`${apiUrl}/books/${b.id}/cover`)
    }).catch((err) => setError(err.message))
  }, [id])

  const chooseCover = (event) => {
    const file = event.target.files[0]
    setError('')
    if (!file) return
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Format sampul harus JPG, JPEG, atau PNG.')
      event.target.value = ''
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Ukuran sampul maksimal 2 MB.')
      event.target.value = ''
      return
    }
    setCover(file)
    setPreview(URL.createObjectURL(file))
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setErrors({})
    const data = new FormData()
    Object.entries(form).forEach(([key, value]) => data.append(key, value))
    if (cover) data.append('cover', cover)
    if (id) data.append('_method', 'PATCH')
    try {
      await apiRequest(id ? `/books/${id}` : '/books', { method: 'POST', body: data })
      navigate('/books')
    } catch (err) {
      setError(err.message)
      setErrors(err.errors)
    }
  }

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value })
  const fieldError = (name) => errors[name]?.[0]

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border bg-white p-7 shadow-sm">
      <h1 className="mb-6 text-2xl font-bold">{id ? 'Ubah Buku' : 'Tambah Buku'}</h1>
      {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</div>}
      <form onSubmit={submit} className="space-y-4">
        {[
          ['judul', 'Judul'], ['penulis', 'Penulis'], ['penerbit', 'Penerbit'],
          ['tahun_terbit', 'Tahun Terbit'], ['stok', 'Stok'],
        ].map(([name, label]) => (
          <label key={name} className="block text-sm font-medium">{label}
            <input name={name} type={name === 'tahun_terbit' || name === 'stok' ? 'number' : 'text'} value={form[name]} onChange={update} className="mt-1 w-full rounded-lg border px-3 py-2" />
            {fieldError(name) && <span className="mt-1 block text-xs text-red-600">{fieldError(name)}</span>}
          </label>
        ))}
        <label className="block text-sm font-medium">Sampul (JPG/JPEG/PNG, maks. 2 MB)
          <input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={chooseCover} className="mt-1 block w-full" />
          {fieldError('cover') && <span className="mt-1 block text-xs text-red-600">{fieldError('cover')}</span>}
        </label>
        {preview && <img src={preview} alt="Pratinjau sampul" className="h-48 w-full rounded-lg object-cover" />}
        <button className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white">Simpan</button>
      </form>
    </div>
  )
}
