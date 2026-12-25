import { useEffect, useState } from 'react';
import api from '../services/api';
import Navbar from '../components/Navbar';
import LoanApprovalTable from '../components/LoanApprovalTable';

export default function AdminDashboard() {
  const [allAccounts, setAllAccounts] = useState([]);
  const [pendingLoans, setPendingLoans] = useState([]);
  const [message, setMessage] = useState('');
  const [updatingAcc, setUpdatingAcc] = useState(null);

  const fetchDashboardData = async () => {
    try {
      const [loansRes, accountsRes] = await Promise.all([
        api.get('/loans/pending'),
        api.get('/accounts'),
      ]);
      setPendingLoans(loansRes.data);
      setAllAccounts(accountsRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleToggleStatus = async (account) => {
    const nextStatus = account.status === 'Active' ? 'Frozen' : 'Active';
    setUpdatingAcc(account.accountNumber);

    try {
      const { data } = await api.patch(
        `/accounts/${account.accountNumber}/status`,
        { status: nextStatus }
      );
      setMessage(data.message);
      fetchDashboardData();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to update account status');
    } finally {
      setUpdatingAcc(null);
    }
  };

  return (
    <div>
      <Navbar />
      <div style={{ maxWidth: '900px', margin: '30px auto', fontFamily: 'sans-serif' }}>
        <h2>Admin Dashboard</h2>

        {message && <p style={{ color: 'blue', fontWeight: 'bold' }}>{message}</p>}

        {/* Customer Accounts Directory & Freeze Controls */}
        <div style={{ marginBottom: '30px' }}>
          <h3>All Customer Accounts</h3>
          {allAccounts.length === 0 ? (
            <p>No customer accounts found.</p>
          ) : (
            <table border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th>Account #</th>
                  <th>Customer Name</th>
                  <th>Email</th>
                  <th>Type</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th>Admin Action</th>
                </tr>
              </thead>
              <tbody>
                {allAccounts.map((acc) => (
                  <tr key={acc._id}>
                    <td>{acc.accountNumber}</td>
                    <td>{acc.userId?.fullName || 'N/A'}</td>
                    <td>{acc.userId?.email || 'N/A'}</td>
                    <td>{acc.accountType}</td>
                    <td>GMD {acc.balance}</td>
                    <td style={{ color: acc.status === 'Frozen' ? '#dc2626' : '#16a34a', fontWeight: 'bold' }}>
                      {acc.status}
                    </td>
                    <td>
                      <button
                        onClick={() => handleToggleStatus(acc)}
                        disabled={updatingAcc === acc.accountNumber}
                        style={{
                          padding: '5px 10px',
                          backgroundColor: acc.status === 'Active' ? '#dc2626' : '#16a34a',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                        }}
                      >
                        {updatingAcc === acc.accountNumber
                          ? 'Updating...'
                          : acc.status === 'Active'
                          ? 'Freeze'
                          : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pending Microloan Approvals */}
        <h3>Pending Microloan Approvals</h3>
        <LoanApprovalTable
          loans={pendingLoans}
          onDecisionSuccess={fetchDashboardData}
          onMessage={setMessage}
        />
      </div>
    </div>
  );
}
