import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getDashboardPath = () => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/admin';
    if (user.role === 'teller') return '/teller';
    return '/dashboard';
  };

  return (
    <nav
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 24px',
        backgroundColor: '#1e3a8a',
        color: '#fff',
        fontFamily: 'sans-serif',
      }}
    >
      <Link
        to={getDashboardPath()}
        style={{ color: '#fff', textDecoration: 'none', fontWeight: 'bold', fontSize: '18px' }}
      >
        CoopBank
      </Link>

      {user ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <span>
            {user.fullName} ({user.role.toUpperCase()})
          </span>
          <button
            onClick={handleLogout}
            style={{
              padding: '6px 12px',
              backgroundColor: '#ef4444',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            Logout
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: '12px' }}>
          <Link to="/login" style={{ color: '#fff', textDecoration: 'none' }}>
            Login
          </Link>
          <Link to="/register" style={{ color: '#fff', textDecoration: 'none' }}>
            Register
          </Link>
        </div>
      )}
    </nav>
  );
}
