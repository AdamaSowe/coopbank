import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function StaffPortal() {
  const [searchAcc, setSearchAcc] = useState('');
  const [customerAcc, setCustomerAcc] = useState(null);
  const [cashForm, setCashForm] = useState({ type: 'deposit', amount: '' });
  const [pendingLoans, setPendingLoans] = useState([]);
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const fetchPendingLoans = async () => {
    try {
      const { data } = await api.get('/loans/pending'); // Match your backend route
      setPendingLoans(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPendingLoans();
  }, []);

  const handleLookup = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.get(`/accounts/${searchAcc}`); // Match your lookup route
      setCustomerAcc(data);
      setMessage('');
    } catch (err) {
      setCustomerAcc(null);
      setMessage('Account not found');
    }
  };

  const handleCashTransaction = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/transactions/${cashForm.type}`, {
        accountNumber: customerAcc.accountNumber,
        amount: Number(cashForm.amount),
      });
      setMessage(`${cashForm.type.toUpperCase()} completed!`);
      setCashForm({ ...cashForm, amount: '' });
      handleLookup(e); // Refresh customer balance
    } catch (err) {
      setMessage(err.response?.data?.message || 'Transaction failed');
    }
  };

  const handleLoanDecision = async (loanId, status) => {
    try {
      await api.patch(`/loans/${loanId}`, { status }); // e.g., 'approved' or 'rejected'
      setMessage(`Loan ${status}!`);
      fetchPendingLoans();
    } catch (err) {
      setMessage('Failed to update loan');
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '30px auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>Teller & Admin Portal</h2>
        <button onClick={() => { localStorage.clear(); navigate('/'); }}>Logout</button>
      </div>

      {message && <p style={{ color: 'green', fontWeight: 'bold' }}>{message}</p>}

      {/* Customer Lookup & Cash Deposit/Withdraw */}
      <div style={{ border: '1px solid #ccc', padding: '15px', marginBottom: '25px' }}>
        <h3>Customer Lookup & Teller Operations</h3>
        <form onSubmit={handleLookup} style={{ marginBottom: '15px' }}>
          <input
            type="text"
            placeholder="Enter Account Number"
            value={searchAcc}
            onChange={(e) => setSearchAcc(e.target.value)}
            required
          />
          <button type="submit">Lookup Account</button>
        </form>

        {customerAcc && (
          <div>
            <p><strong>Account:</strong> {customerAcc.accountNumber} | <strong>Balance:</strong> GMD {customerAcc.balance}</p>
            <form onSubmit={handleCashTransaction} style={{ display: 'flex', gap: '10px' }}>
              <select onChange={(e) => setCashForm({ ...cashForm, type: e.target.value })}>
                <option value="deposit">Cash Deposit</option>
                <option value="withdraw">Cash Withdrawal</option>
              </select>
              <input
                type="number"
                placeholder="Amount"
                value={cashForm.amount}
                onChange={(e) => setCashForm({ ...cashForm, amount: e.target.value })}
                required
              />
              <button type="submit">Process</button>
            </form>
          </div>
        )}
      </div>

          <h3>Pending Microloan Approvals</h3>
      <table border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th>Customer</th>
            <th>Account #</th>
            <th>Amount Requested</th>
            <th>Duration</th>
            <th>Purpose</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {pendingLoans.map((loan) => (
            <tr key={loan._id}>
              <td>{loan.borrowerId?.fullName}</td>
              <td>{loan.accountId?.accountNumber}</td>
              <td>GMD {loan.amountRequested}</td>
              <td>{loan.durationMonths} months</td>
              <td>{loan.purpose}</td>
              <td>
                <button onClick={() => handleLoanDecision(loan._id, 'Approved')}>Approve</button>{' '}
                <button onClick={() => handleLoanDecision(loan._id, 'Rejected')}>Reject</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
