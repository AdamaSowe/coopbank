import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function Register() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    nationalId: '',
    role: 'customer',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const { data } = await api.post('/auth/register', formData);
      setSuccess(
        data.accountNumber
          ? `Registration successful! Your Savings Account Number is ${data.accountNumber}.`
          : `Staff account (${formData.role.toUpperCase()}) created successfully!`
      );
      setFormData({
        fullName: '',
        email: '',
        password: '',
        phone: '',
        nationalId: '',
        role: 'customer',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '420px', margin: '50px auto', fontFamily: 'sans-serif' }}>
      <h2>Create CoopBank Account</h2>

      {error && (
        <p style={{ color: '#dc2626', backgroundColor: '#fee2e2', padding: '10px', borderRadius: '4px' }}>
          {error}
        </p>
      )}

      {success && (
        <div
          style={{
            color: '#15803d',
            backgroundColor: '#dcfce7',
            padding: '12px',
            borderRadius: '4px',
            marginBottom: '15px',
          }}
        >
          <p style={{ margin: '0 0 10px 0', fontWeight: 'bold' }}>{success}</p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            style={{
              padding: '8px 14px',
              backgroundColor: '#16a34a',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            Go to Login
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <input
          type="text"
          placeholder="Full Name"
          value={formData.fullName}
          required
          onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
          style={{ padding: '8px' }}
        />
        <input
          type="email"
          placeholder="Email"
          value={formData.email}
          required
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          style={{ padding: '8px' }}
        />
        <input
          type="password"
          placeholder="Password"
          value={formData.password}
          required
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          style={{ padding: '8px' }}
        />
        <input
          type="text"
          placeholder="Phone Number"
          value={formData.phone}
          required
          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          style={{ padding: '8px' }}
        />
        <input
          type="text"
          placeholder="National ID"
          value={formData.nationalId}
          required
          onChange={(e) => setFormData({ ...formData, nationalId: e.target.value })}
          style={{ padding: '8px' }}
        />
        <select
          value={formData.role}
          onChange={(e) => setFormData({ ...formData, role: e.target.value })}
          style={{ padding: '8px' }}
        >
          <option value="customer">Customer</option>
          <option value="teller">Teller</option>
          <option value="admin">Admin</option>
        </select>
        <button
          type="submit"
          disabled={loading}
          style={{ padding: '10px', cursor: loading ? 'not-allowed' : 'pointer' }}
        >
          {loading ? 'Registering...' : 'Register'}
        </button>
      </form>

      <p style={{ marginTop: '15px' }}>
        Already have an account? <Link to="/login">Login here</Link>
      </p>
    </div>
  );
}
