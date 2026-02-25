import { BrowserRouter as Router, Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom';
import Library from './pages/Library';
import Reader from './pages/Reader';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Subscription from './pages/Subscription';
import useStore from './store';

const Layout = ({ children }) => {
  const { logout, user } = useStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100%' }}>
      <nav style={{ padding: '15px 20px', borderBottom: '1px solid #333', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#222' }}>
        <Link to="/" style={{ fontSize: '1.2em', fontWeight: 'bold', color: '#fff', textDecoration: 'none' }}>📚 AI Audiobook</Link>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          {!user?.is_premium && <Link to="/subscription" style={{ color: '#ffd700', textDecoration: 'none', fontWeight: 'bold', border: '1px solid #ffd700', padding: '5px 10px', borderRadius: '4px' }}>Go Pro</Link>}
          <Link to="/settings" style={{ color: '#ccc', textDecoration: 'none' }}>Settings</Link>
          <button onClick={handleLogout} style={{ background: 'transparent', border: 'none', color: '#ccc', cursor: 'pointer', fontSize: '0.9em' }}>
            Logout
          </button>
        </div>
      </nav>
      <div style={{ flex: 1, overflow: 'auto', background: '#1a1a1a', padding: '20px' }}>
        {children}
      </div>
    </div>
  );
};

const AppRoutes = () => {
  const { user } = useStore();

  return (
      <Routes>
        <Route path="/login" element={!user ? <Login /> : <Navigate to="/" replace />} />

        <Route path="/" element={
          user ? <Layout><Library /></Layout> : <Navigate to="/login" replace />
        } />

        <Route path="/reader/:bookId" element={
          user ? <Layout><Reader /></Layout> : <Navigate to="/login" replace />
        } />

        <Route path="/settings" element={
          user ? <Layout><Settings /></Layout> : <Navigate to="/login" replace />
        } />

        <Route path="/subscription" element={
          user ? <Layout><Subscription /></Layout> : <Navigate to="/login" replace />
        } />
      </Routes>
  );
};

function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}

export default App;
