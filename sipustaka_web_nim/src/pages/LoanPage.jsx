import { useEffect, useState } from 'react'
import { apiRequest } from '../api/client'

export default function LoanPage() {
  const [loans, setLoans] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    apiRequest('/loans').then((payload) => setLoans(payload.data)).catch((err) => setError(err.message)).finally(() => setLoading(false))
  }

  useEffect(load, [])

  const returnBook = async (loan) => {
    setError('')
    try {
      await apiRequest(`/loans/${loan.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          book_id: loan.book_id,
          tanggal_pinjam: loan.tanggal_pinjam,
          tanggal_kembali: new Date().toISOString().slice(0, 10),
          status: 'Dikembalikan',
        }),
      })
      load()
    } catch (err) {
      setError(err.errors ? Object.values(err.errors).flat().join(' ') : err.message)
    }
  }

  const remove = async (loan) => {
    if (!window.confirm('Hapus peminjaman ini?')) return
    setError('')
    try {
      await apiRequest(`/loans/${loan.id}`, { method: 'DELETE' })
      load()
    } catch (err) { setError(err.message) }
  }

  if (loading) return <p className="py-12 text-center">Memuat peminjaman...</p>

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Peminjaman Saya</h1>
      {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</div>}
      {loans.length === 0 && <p className="rounded-xl border bg-white p-8 text-center text-slate-500">Belum ada peminjaman.</p>}
      <div className="space-y-4">
        {loans.map((loan) => (
          <article key={loan.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-white p-5">
            <div>
              <h2 className="font-bold">{loan.book?.judul || `Buku #${loan.book_id}`}</h2>
              <p className="text-sm text-slate-600">Dipinjam: {loan.tanggal_pinjam}</p>
              {loan.tanggal_kembali && <p className="text-sm text-slate-600">Dikembalikan: {loan.tanggal_kembali}</p>}
              <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${loan.status === 'Dipinjam' ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}`}>
                {loan.status}
              </span>
            </div>
            <div className="flex gap-2">
              {loan.status === 'Dipinjam' && (
                <button onClick={() => returnBook(loan)} className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white">Tandai Dikembalikan</button>
              )}
              <button onClick={() => remove(loan)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600">Hapus</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
