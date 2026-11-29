import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function CustomerDashboard() {
  const [account, setAccount] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [transfer, setTransfer] = useState({ toAccountNumber: '', amount: '' });
  const [loan, setLoan] = useState({ amount: '', purpose: '', durationMonths: 6 });
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const loadDashboardData = async () => {
    try {
      const accRes = await api.get('/accounts/me');
      setAccount(accRes.data);

      if (accRes.data?._id) {
        const txRes = await api.get(`/transactions/history/${accRes.data._id}`);
        setTransactions(txRes.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleTransfer = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/transactions/transfer', {
        fromAccountNumber: account.accountNumber,
        toAccountNumber: transfer.toAccountNumber,
        amount: Number(transfer.amount),
      });
      setMessage(data.message);
      setTransfer({ toAccountNumber: '', amount: '' });
      loadDashboardData();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Transfer failed');
    }
  };

  const handleLoanRequest = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/loans/request', {
        amount: Number(loan.amount),
        purpose: loan.purpose,
        durationMonths: Number(loan.durationMonths),
      });
      setMessage(data.message);
      setLoan({ amount: '', purpose: '', durationMonths: 6 });
    } catch (err) {
      setMessage(err.response?.data?.message || 'Loan request failed');
    }
  };

  const logout = () => {
    localStorage.clear();
    navigate('/');
  };

  return (
    <div style={{ maxWidth: '850px', margin: '30px auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>Customer Dashboard</h2>
        <button onClick={logout}>Logout</button>
      </div>

      {message && <p style={{ color: 'blue', fontWeight: 'bold' }}>{message}</p>}

      <div style={{ padding: '15px', border: '1px solid #ccc', marginBottom: '20px' }}>
        <h3>Account Number: {account?.accountNumber || 'Loading...'}</h3>
        <h2>Balance: GMD {account?.balance ?? 0}</h2>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
        <form onSubmit={handleTransfer} style={{ border: '1px solid #ccc', padding: '15px' }}>
          <h3>Transfer Funds</h3>
          <input
            type="text"
            placeholder="Recipient Account Number"
            value={transfer.toAccountNumber}
            required
            onChange={(e) => setTransfer({ ...transfer, toAccountNumber: e.target.value })}
            style={{ display: 'block', width: '90%', marginBottom: '10px' }}
          />
          <input
            type="number"
            placeholder="Amount"
            value={transfer.amount}
            required
            onChange={(e) => setTransfer({ ...transfer, amount: e.target.value })}
            style={{ display: 'block', width: '90%', marginBottom: '10px' }}
          />
          <button type="submit">Send Money</button>
        </form>

        <form onSubmit={handleLoanRequest} style={{ border: '1px solid #ccc', padding: '15px' }}>
          <h3>Request Microloan</h3>
          <input
            type="number"
            placeholder="Loan Amount"
            value={loan.amount}
            required
            onChange={(e) => setLoan({ ...loan, amount: e.target.value })}
            style={{ display: 'block', width: '90%', marginBottom: '10px' }}
          />
          <input
            type="text"
            placeholder="Loan Purpose"
            value={loan.purpose}
            required
            onChange={(e) => setLoan({ ...loan, purpose: e.target.value })}
            style={{ display: 'block', width: '90%', marginBottom: '10px' }}
          />
          <input
            type="number"
            placeholder="Duration (Months)"
            value={loan.durationMonths}
            required
            onChange={(e) => setLoan({ ...loan, durationMonths: e.target.value })}
            style={{ display: 'block', width: '90%', marginBottom: '10px' }}
          />
          <button type="submit">Apply for Loan</button>
        </form>
      </div>

      <h3>Transaction Ledger</h3>
      <table border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th>Ref ID</th>
            <th>Date</th>
            <th>Type</th>
            <th>Description</th>
            <th>Amount</th>
            <th>Balance After</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => (
            <tr key={tx._id}>
              <td>{tx.referenceId}</td>
              <td>{new Date(tx.createdAt).toLocaleDateString()}</td>
              <td>{tx.type}</td>
              <td>{tx.description}</td>
              <td>GMD {tx.amount}</td>
              <td>GMD {tx.balanceAfter}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
