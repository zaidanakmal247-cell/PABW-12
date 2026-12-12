import { Navigate, Route, Routes, Link, useNavigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import { BookList, BookDetail, BookForm } from './pages/BookPages'
import LoanPage from './pages/LoanPage'

function Layout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen">
      <nav className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/books" className="text-xl font-black text-indigo-700">SiPustaka</Link>
          <div className="flex items-center gap-4 text-sm font-semibold">
            <Link to="/books" className="hover:text-indigo-700">Buku</Link>
            {user && <Link to="/loans" className="hover:text-indigo-700">Peminjaman Saya</Link>}
            {user ? (
              <>
                <span className="hidden text-slate-500 sm:inline">{user.name}</span>
                <button onClick={handleLogout} className="rounded-lg border px-3 py-1.5">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="rounded-lg border px-3 py-1.5">Login</Link>
                <Link to="/register" className="rounded-lg bg-indigo-600 px-3 py-1.5 text-white">Daftar</Link>
              </>
            )}
          </div>
        </div>
      </nav>
      <main className="mx-auto max-w-6xl px-5 py-8">{children}</main>
    </div>
  )
}

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/books" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/books" element={<BookList />} />
        <Route path="/books/:id" element={<BookDetail />} />
        <Route path="/books/new" element={<ProtectedRoute><BookForm /></ProtectedRoute>} />
        <Route path="/books/:id/edit" element={<ProtectedRoute><BookForm /></ProtectedRoute>} />
        <Route path="/loans" element={<ProtectedRoute><LoanPage /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/books" replace />} />
      </Routes>
    </Layout>
  )
}

export default App
