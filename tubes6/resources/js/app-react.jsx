import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../css/app.css';

const TOKEN_KEY = 'parktrack_api_token';
const USER_KEY = 'parktrack_api_user';

function getStored(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

function apiRequest(path, options = {}) {
    const token = localStorage.getItem(TOKEN_KEY);
    return fetch(path, {
        ...options,
        headers: {
            Accept: 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
            ...options.headers,
        },
    }).then(async (response) => {
        const body = await response.json().catch(() => null);
        if (!response.ok) {
            const message = body?.errors
                ? Object.values(body.errors).flat().join(' ')
                : body?.message || `Permintaan gagal (HTTP ${response.status})`;
            throw new Error(message);
        }
        return body;
    });
}

function navigate(path) {
    window.location.hash = path;
}

function useHashRoute() {
    const [route, setRoute] = useState(window.location.hash.slice(1) || '/reservasi');
    useEffect(() => {
        const handler = () => setRoute(window.location.hash.slice(1) || '/reservasi');
        window.addEventListener('hashchange', handler);
        return () => window.removeEventListener('hashchange', handler);
    }, []);
    return route;
}

function Login({ onLogin }) {
    const [mode, setMode] = useState('login');
    const [fields, setFields] = useState({ name: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    async function submit(event) {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
            const path = mode === 'login' ? '/api/login' : '/api/register';
            const body = mode === 'login'
                ? { email: fields.email, password: fields.password }
                : fields;
            const result = await apiRequest(path, { method: 'POST', body: JSON.stringify(body) });
            localStorage.setItem(TOKEN_KEY, result.data.token);
            localStorage.setItem(USER_KEY, JSON.stringify(result.data.user));
            onLogin(result.data.user);
            navigate('/reservasi');
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <main className="react-login react-card">
            <h1>ParkTrack API</h1>
            <p className="react-muted">Masuk menggunakan REST API berbasis bearer token.</p>
            {error && <div className="react-alert">{error}</div>}
            <form className="react-form" onSubmit={submit}>
                {mode === 'register' && (
                    <label>Nama
                        <input required value={fields.name} onChange={(e) => setFields({ ...fields, name: e.target.value })} />
                    </label>
                )}
                <label>Email
                    <input type="email" required value={fields.email} onChange={(e) => setFields({ ...fields, email: e.target.value })} />
                </label>
                <label>Password
                    <input type="password" required minLength="8" value={fields.password} onChange={(e) => setFields({ ...fields, password: e.target.value })} />
                </label>
                <button className="react-btn" disabled={busy}>{busy ? 'Memproses...' : mode === 'login' ? 'Login' : 'Daftar'}</button>
            </form>
            <button className="react-btn secondary" style={{ marginTop: 12 }} onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
                {mode === 'login' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Login'}
            </button>
        </main>
    );
}

function Layout({ user, onLogout, children }) {
    return (
        <div className="react-app">
            <nav className="react-nav">
                <div>
                    <a className="react-nav-brand" href="#/reservasi">ParkTrack React</a>
                    <a href="#/reservasi">Reservasi</a>
                    {user?.role === 'petugas' && <a href="#/kategori">Kategori</a>}
                </div>
                <div className="react-user">
                    <span>{user?.name} <span className="react-badge">{user?.role}</span></span>
                    <button className="react-btn secondary small" onClick={onLogout}>Logout</button>
                </div>
            </nav>
            <main className="react-shell">{children}</main>
        </div>
    );
}

function Notice({ notice }) {
    if (!notice) return null;
    return <div className={`react-alert ${notice.type === 'success' ? 'react-success' : ''}`}>{notice.text}</div>;
}

function KategoriPage({ user }) {
    const [items, setItems] = useState([]);
    const [fields, setFields] = useState({ nama_kategori: '', deskripsi: '' });
    const [editing, setEditing] = useState(null);
    const [notice, setNotice] = useState(null);

    async function load() {
        const result = await apiRequest('/api/kategori');
        setItems(result.data);
    }
    useEffect(() => { load().catch((e) => setNotice({ text: e.message })); }, []);

    async function submit(event) {
        event.preventDefault();
        try {
            const result = await apiRequest(editing ? `/api/kategori/${editing}` : '/api/kategori', {
                method: editing ? 'PUT' : 'POST',
                body: JSON.stringify(fields),
            });
            setNotice({ text: result.message, type: 'success' });
            setEditing(null);
            setFields({ nama_kategori: '', deskripsi: '' });
            await load();
        } catch (e) { setNotice({ text: e.message }); }
    }

    async function remove(id) {
        if (!window.confirm('Hapus kategori ini?')) return;
        try {
            const result = await apiRequest(`/api/kategori/${id}`, { method: 'DELETE' });
            setNotice({ text: result.message, type: 'success' });
            await load();
        } catch (e) { setNotice({ text: e.message }); }
    }

    if (user.role !== 'petugas') {
        return <div className="react-card"><h1>Akses ditolak</h1><p>Halaman kategori hanya untuk petugas.</p></div>;
    }

    return (
        <>
            <h1>Kategori Parkir</h1>
            <Notice notice={notice} />
            <div className="react-grid">
                <div className="react-card">
                    <h2>{editing ? 'Edit kategori' : 'Tambah kategori'}</h2>
                    <form className="react-form" onSubmit={submit}>
                        <label>Nama kategori
                            <input required maxLength="100" value={fields.nama_kategori} onChange={(e) => setFields({ ...fields, nama_kategori: e.target.value })} />
                        </label>
                        <label>Deskripsi
                            <textarea rows="4" maxLength="1000" value={fields.deskripsi} onChange={(e) => setFields({ ...fields, deskripsi: e.target.value })} />
                        </label>
                        <button className="react-btn">{editing ? 'Simpan perubahan' : 'Tambah'}</button>
                        {editing && <button type="button" className="react-btn secondary" onClick={() => { setEditing(null); setFields({ nama_kategori: '', deskripsi: '' }); }}>Batal</button>}
                    </form>
                </div>
                <div className="react-card react-table-wrap">
                    <table className="react-table">
                        <thead><tr><th>Nama</th><th>Deskripsi</th><th>Aksi</th></tr></thead>
                        <tbody>
                            {items.map((item) => (
                                <tr key={item.id}>
                                    <td><strong>{item.nama_kategori}</strong></td>
                                    <td>{item.deskripsi || '—'}</td>
                                    <td className="react-actions">
                                        <button className="react-btn small" onClick={() => { setEditing(item.id); setFields({ nama_kategori: item.nama_kategori, deskripsi: item.deskripsi || '' }); }}>Edit</button>
                                        <button className="react-btn small danger" onClick={() => remove(item.id)}>Hapus</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}

function ReservasiPage({ user }) {
    const empty = { kategori_id: '', nama_pengguna: '', nomor_plat: '', tanggal_reservasi: '', durasi_jam: '', status: 'pending', denda_nominal: '', denda_keterangan: '' };
    const [items, setItems] = useState([]);
    const [kategoris, setKategoris] = useState([]);
    const [fields, setFields] = useState(empty);
    const [editing, setEditing] = useState(null);
    const [notice, setNotice] = useState(null);
    const [stnkLoading, setStnkLoading] = useState(null);

    async function load() {
        const [reservasiResult, kategoriResult] = await Promise.all([
            apiRequest('/api/reservasi'),
            apiRequest('/api/kategori'),
        ]);
        setItems(reservasiResult.data);
        setKategoris(kategoriResult.data);
    }
    useEffect(() => { load().catch((e) => setNotice({ text: e.message })); }, []);

    function edit(item) {
        setEditing(item.id);
        setNotice(null);
        if (user.role === 'petugas') {
            setFields({ ...empty, status: item.status, denda_nominal: item.denda_nominal || '', denda_keterangan: item.denda_keterangan || '' });
        } else {
            setFields({
                ...empty,
                kategori_id: String(item.kategori_id),
                nama_pengguna: item.nama_pengguna,
                nomor_plat: item.nomor_plat,
                tanggal_reservasi: item.tanggal_reservasi?.slice(0, 10) || '',
                durasi_jam: String(item.durasi_jam),
            });
        }
    }

    async function submit(event) {
        event.preventDefault();
        try {
            let options;
            if (user.role === 'petugas') {
                options = { method: 'PUT', body: JSON.stringify({
                    status: fields.status,
                    denda_nominal: fields.denda_nominal || null,
                    denda_keterangan: fields.denda_keterangan,
                }) };
            } else {
                const form = new FormData(event.currentTarget);
                if (editing) form.append('_method', 'PUT');
                options = { method: 'POST', body: form };
            }
            const result = await apiRequest(editing ? `/api/reservasi/${editing}` : '/api/reservasi', options);
            setNotice({ text: result.message, type: 'success' });
            setEditing(null);
            setFields(empty);
            await load();
        } catch (e) { setNotice({ text: e.message }); }
    }

    async function remove(id) {
        if (!window.confirm('Hapus reservasi ini?')) return;
        try {
            const result = await apiRequest(`/api/reservasi/${id}`, { method: 'DELETE' });
            setNotice({ text: result.message, type: 'success' });
            if (editing === id) { setEditing(null); setFields(empty); }
            await load();
        } catch (e) { setNotice({ text: e.message }); }
    }

    async function openStnk(id) {
        setStnkLoading(id);
        try {
            const token = localStorage.getItem(TOKEN_KEY);
            const response = await fetch(`/api/reservasi/${id}/stnk`, { headers: { Authorization: `Bearer ${token}` } });
            if (!response.ok) throw new Error('Berkas STNK tidak dapat dibuka.');
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            window.open(url, '_blank', 'noopener');
            setTimeout(() => URL.revokeObjectURL(url), 60000);
        } catch (e) { setNotice({ text: e.message }); }
        finally { setStnkLoading(null); }
    }

    return (
        <>
            <h1>Reservasi Parkir</h1>
            <p className="react-muted">Kelola kategori dan reservasi melalui REST API dengan bearer token.</p>
            <Notice notice={notice} />
            {(!editing || user.role === 'petugas') && (
                <div className="react-card" style={{ marginBottom: 20 }}>
                    <h2>{editing ? 'Perbarui reservasi' : 'Buat reservasi'}</h2>
                    {user.role === 'petugas' ? (
                        editing ? (
                            <form className="react-form" onSubmit={submit}>
                                <label>Status
                                    <select value={fields.status} onChange={(e) => setFields({ ...fields, status: e.target.value })}>
                                        <option value="pending">pending</option><option value="disetujui">disetujui</option><option value="selesai">selesai</option>
                                    </select>
                                </label>
                                <label>Denda nominal
                                    <input type="number" min="0" value={fields.denda_nominal} onChange={(e) => setFields({ ...fields, denda_nominal: e.target.value })} />
                                </label>
                                <label>Keterangan denda
                                    <textarea value={fields.denda_keterangan} onChange={(e) => setFields({ ...fields, denda_keterangan: e.target.value })} />
                                </label>
                                <div className="react-actions"><button className="react-btn">Simpan</button><button type="button" className="react-btn secondary" onClick={() => { setEditing(null); setFields(empty); }}>Batal</button></div>
                            </form>
                        ) : <p className="react-muted">Pilih “Status / denda” pada data reservasi untuk mengubahnya.</p>
                    ) : (
                        <form className="react-form" onSubmit={submit} encType="multipart/form-data">
                            <div className="react-grid-wide">
                                <label>Nama pengguna<input name="nama_pengguna" required value={fields.nama_pengguna} onChange={(e) => setFields({ ...fields, nama_pengguna: e.target.value })} /></label>
                                <label>Nomor plat<input name="nomor_plat" required value={fields.nomor_plat} onChange={(e) => setFields({ ...fields, nomor_plat: e.target.value })} /></label>
                            </div>
                            <div className="react-grid-wide">
                                <label>Kategori
                                    <select name="kategori_id" required value={fields.kategori_id} onChange={(e) => setFields({ ...fields, kategori_id: e.target.value })}>
                                        <option value="">Pilih kategori</option>
                                        {kategoris.map((item) => <option key={item.id} value={item.id}>{item.nama_kategori}</option>)}
                                    </select>
                                </label>
                                <label>Tanggal reservasi<input name="tanggal_reservasi" type="date" required value={fields.tanggal_reservasi} onChange={(e) => setFields({ ...fields, tanggal_reservasi: e.target.value })} /></label>
                            </div>
                            <div className="react-grid-wide">
                                <label>Durasi (jam)<input name="durasi_jam" type="number" min="1" max="24" required value={fields.durasi_jam} onChange={(e) => setFields({ ...fields, durasi_jam: e.target.value })} /></label>
                                <label>Berkas STNK<input name="file_stnk" type="file" accept=".jpg,.jpeg,.png,.pdf" /></label>
                            </div>
                            <div className="react-actions"><button className="react-btn">{editing ? 'Simpan perubahan' : 'Buat reservasi'}</button>{editing && <button type="button" className="react-btn secondary" onClick={() => { setEditing(null); setFields(empty); }}>Batal</button>}</div>
                        </form>
                    )}
                </div>
            )}

            <div className="react-card react-table-wrap">
                <table className="react-table">
                    <thead><tr>{user.role === 'petugas' && <th>Pemilik</th>}<th>Nama / Plat</th><th>Kategori</th><th>Tanggal</th><th>Durasi</th><th>Status</th><th>Denda</th><th>STNK</th><th>Aksi</th></tr></thead>
                    <tbody>
                        {items.map((item) => (
                            <tr key={item.id}>
                                {user.role === 'petugas' && <td>{item.user?.name || '—'}</td>}
                                <td><strong>{item.nama_pengguna}</strong><br />{item.nomor_plat}</td>
                                <td>{item.kategori?.nama_kategori || '—'}</td>
                                <td>{String(item.tanggal_reservasi).slice(0, 10)}</td>
                                <td>{item.durasi_jam} jam</td>
                                <td><span className="react-badge">{item.status}</span></td>
                                <td>{item.denda_nominal ? `Rp ${Number(item.denda_nominal).toLocaleString('id-ID')}` : '—'}</td>
                                <td>{item.file_stnk
                                    ? <button className="react-btn small secondary" disabled={stnkLoading === item.id} onClick={() => openStnk(item.id)}>{stnkLoading === item.id ? 'Memuat...' : 'Buka'}</button>
                                    : '—'}
                                </td>
                                <td className="react-actions">
                                    <button className="react-btn small" onClick={() => edit(item)}>{user.role === 'petugas' ? 'Status / denda' : 'Edit'}</button>
                                    {user.role === 'user' && <button className="react-btn small danger" onClick={() => remove(item.id)}>Hapus</button>}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}

function App() {
    const [user, setUser] = useState(() => getStored(USER_KEY));
    const route = useHashRoute();

    async function logout() {
        try { await apiRequest('/api/logout', { method: 'POST' }); } catch {}
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setUser(null);
        window.location.hash = '/login';
    }

    if (!user || !localStorage.getItem(TOKEN_KEY)) {
        return <div className="react-app"><Login onLogin={setUser} /></div>;
    }

    return (
        <Layout user={user} onLogout={logout}>
            {route === '/kategori'
                ? <KategoriPage user={user} />
                : <ReservasiPage user={user} />}
        </Layout>
    );
}

const root = document.getElementById('react-api-root');
if (root) createRoot(root).render(<App />);
