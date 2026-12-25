import { useEffect, useState } from 'react';
import api from '../services/api';
import Navbar from '../components/Navbar';

export default function TellerDashboard() {
  const [searchAcc, setSearchAcc] = useState('');
  const [customerAcc, setCustomerAcc] = useState(null);
  const [allAccounts, setAllAccounts] = useState([]);
  const [cashForm, setCashForm] = useState({ type: 'deposit', amount: '' });
  const [message, setMessage] = useState('');

  const fetchAccounts = async () => {
    try {
      const { data } = await api.get('/accounts');
      setAllAccounts(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const lookupAccount = async (accNum) => {
    try {
      const { data } = await api.get(`/accounts/${accNum.trim()}`);
      setSearchAcc(accNum.trim());
      setCustomerAcc(data);
      setMessage('');
    } catch (err) {
      setCustomerAcc(null);
      setMessage(err.response?.data?.message || 'Account not found');
    }
  };

  const handleLookup = (e) => {
    e.preventDefault();
    lookupAccount(searchAcc);
  };

  const handleCashTransaction = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post(`/transactions/${cashForm.type}`, {
        accountNumber: customerAcc.accountNumber,
        amount: Number(cashForm.amount),
      });
      setMessage(data.message || `${cashForm.type.toUpperCase()} completed!`);
      setCashForm({ ...cashForm, amount: '' });
      lookupAccount(customerAcc.accountNumber);
      fetchAccounts();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Transaction failed');
    }
  };

  return (
    <div>
      <Navbar />
      <div style={{ maxWidth: '900px', margin: '30px auto', fontFamily: 'sans-serif' }}>
        <h2>Teller Dashboard</h2>

        {message && <p style={{ color: 'green', fontWeight: 'bold' }}>{message}</p>}

        {/* Counter Lookup & Cash Operations */}
        <div style={{ border: '1px solid #ccc', padding: '15px', marginBottom: '25px' }}>
          <h3>Customer Lookup & Counter Cash Operations</h3>
          <form onSubmit={handleLookup} style={{ marginBottom: '15px', display: 'flex', gap: '10px' }}>
            <input
              type="text"
              placeholder="Enter 10-digit Account Number"
              value={searchAcc}
              onChange={(e) => setSearchAcc(e.target.value)}
              required
              style={{ padding: '6px', width: '250px' }}
            />
            <button type="submit">Lookup Account</button>
          </form>

          {customerAcc && (
            <div style={{ backgroundColor: '#f8fafc', padding: '12px', borderRadius: '4px' }}>
              <p>
                <strong>Holder:</strong> {customerAcc.userId?.fullName} |{' '}
                <strong>Account:</strong> {customerAcc.accountNumber} |{' '}
                <strong>Status:</strong>{' '}
                <span style={{ color: customerAcc.status === 'Frozen' ? 'red' : 'green' }}>
                  {customerAcc.status}
                </span>{' '}
                | <strong>Balance:</strong> GMD {customerAcc.balance}
              </p>
              <form onSubmit={handleCashTransaction} style={{ display: 'flex', gap: '10px' }}>
                <select
                  value={cashForm.type}
                  onChange={(e) => setCashForm({ ...cashForm, type: e.target.value })}
                  style={{ padding: '6px' }}
                >
                  <option value="deposit">Cash Deposit</option>
                  <option value="withdraw">Cash Withdrawal</option>
                </select>
                <input
                  type="number"
                  min="1"
                  placeholder="Amount (GMD)"
                  value={cashForm.amount}
                  onChange={(e) => setCashForm({ ...cashForm, amount: e.target.value })}
                  required
                  style={{ padding: '6px' }}
                />
                <button type="submit" disabled={customerAcc.status === 'Frozen'}>
                  Process Transaction
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Customer Accounts Directory */}
        <div>
          <h3>Customer Accounts Directory</h3>
          {allAccounts.length === 0 ? (
            <p>No customer accounts found.</p>
          ) : (
            <table border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th>Account #</th>
                  <th>Customer Name</th>
                  <th>Type</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {allAccounts.map((acc) => (
                  <tr key={acc._id}>
                    <td>{acc.accountNumber}</td>
                    <td>{acc.userId?.fullName || 'N/A'}</td>
                    <td>{acc.accountType}</td>
                    <td>GMD {acc.balance}</td>
                    <td style={{ color: acc.status === 'Frozen' ? 'red' : 'green', fontWeight: 'bold' }}>
                      {acc.status}
                    </td>
                    <td>
                      <button onClick={() => lookupAccount(acc.accountNumber)}>
                        Select
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
