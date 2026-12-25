import { useEffect, useState } from 'react';
import api from '../services/api';
import Navbar from '../components/Navbar';
import TransferForm from '../components/TransferForm';

export default function CustomerDashboard() {
  const [account, setAccount] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loans, setLoans] = useState([]);
  const [loan, setLoan] = useState({ amount: '', purpose: '', durationMonths: 6 });
  const [repayInputs, setRepayInputs] = useState({});
  const [message, setMessage] = useState('');

  const loadDashboardData = async () => {
    try {
      const [accRes, loansRes] = await Promise.all([
        api.get('/accounts/me'),
        api.get('/loans/my-loans'),
      ]);
      setAccount(accRes.data);
      setLoans(loansRes.data);

      if (accRes.data?._id) {
        const txRes = await api.get(`/transactions/history/${accRes.data._id}`);
        setTransactions(txRes.data);
      }
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to load account data');
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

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
      loadDashboardData();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Loan request failed');
    }
  };

  const handleRepayLoan = async (loanId) => {
    const amount = Number(repayInputs[loanId]);
    if (!amount || amount < 1) {
      setMessage('Enter a valid repayment amount');
      return;
    }

    try {
      const { data } = await api.post(`/loans/${loanId}/repay`, { amount });
      setMessage(data.message);
      setRepayInputs((prev) => ({ ...prev, [loanId]: '' }));
      loadDashboardData();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Loan repayment failed');
    }
  };

  const getStatusColor = (status) => {
    if (status === 'Approved') return '#2563eb';
    if (status === 'Paid') return '#16a34a';
    if (status === 'Rejected') return '#dc2626';
    return '#d97706'; // Pending
  };

  return (
    <div>
      <Navbar />
      <div style={{ maxWidth: '900px', margin: '30px auto', fontFamily: 'sans-serif' }}>
        <h2>Customer Dashboard</h2>

        {message && <p style={{ color: 'blue', fontWeight: 'bold' }}>{message}</p>}

        {/* Account Summary */}
        <div style={{ padding: '15px', border: '1px solid #ccc', marginBottom: '20px' }}>
          <h3>
            Account Number: {account?.accountNumber || 'Loading...'} ({account?.accountType || 'Savings'})
          </h3>
          <p>
            <strong>Status:</strong>{' '}
            <span style={{ color: account?.status === 'Frozen' ? 'red' : 'green' }}>
              {account?.status || 'Active'}
            </span>
          </p>
          <h2>Balance: GMD {account?.balance ?? 0}</h2>
        </div>

        {/* Transfer & Microloan Request Forms */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
          <TransferForm
            account={account}
            onTransferSuccess={loadDashboardData}
            onMessage={setMessage}
          />

          <form onSubmit={handleLoanRequest} style={{ border: '1px solid #ccc', padding: '15px' }}>
            <h3>Request Microloan (5% Interest)</h3>
            <input
              type="number"
              min="100"
              placeholder="Loan Amount (Min GMD 100)"
              value={loan.amount}
              required
              onChange={(e) => setLoan({ ...loan, amount: e.target.value })}
              style={{ display: 'block', width: '90%', marginBottom: '10px', padding: '6px' }}
            />
            <input
              type="text"
              placeholder="Loan Purpose"
              value={loan.purpose}
              required
              onChange={(e) => setLoan({ ...loan, purpose: e.target.value })}
              style={{ display: 'block', width: '90%', marginBottom: '10px', padding: '6px' }}
            />
            <input
              type="number"
              min="1"
              placeholder="Duration (Months)"
              value={loan.durationMonths}
              required
              onChange={(e) => setLoan({ ...loan, durationMonths: e.target.value })}
              style={{ display: 'block', width: '90%', marginBottom: '10px', padding: '6px' }}
            />
            <button type="submit" disabled={account?.status === 'Frozen'}>
              Apply for Loan
            </button>
          </form>
        </div>

        {/* Customer Loans & Repayments */}
        <div style={{ marginBottom: '30px' }}>
          <h3>My Microloans</h3>
          {loans.length === 0 ? (
            <p>You have not applied for any microloans yet.</p>
          ) : (
            <table border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th>Purpose</th>
                  <th>Principal</th>
                  <th>Total Due (5%)</th>
                  <th>Repaid</th>
                  <th>Remaining</th>
                  <th>Status</th>
                  <th>Repayment</th>
                </tr>
              </thead>
              <tbody>
                {loans.map((item) => {
                  const totalDue =
                    item.amountRequested + (item.amountRequested * item.interestRate) / 100;
                  const remaining = Number((totalDue - item.amountRepaid).toFixed(2));

                  return (
                    <tr key={item._id}>
                      <td>{item.purpose}</td>
                      <td>GMD {item.amountRequested}</td>
                      <td>GMD {totalDue}</td>
                      <td>GMD {item.amountRepaid}</td>
                      <td>GMD {remaining}</td>
                      <td style={{ color: getStatusColor(item.status), fontWeight: 'bold' }}>
                        {item.status}
                      </td>
                      <td>
                        {item.status === 'Approved' ? (
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <input
                              type="number"
                              min="1"
                              max={remaining}
                              placeholder={`Max ${remaining}`}
                              value={repayInputs[item._id] || ''}
                              onChange={(e) =>
                                setRepayInputs({ ...repayInputs, [item._id]: e.target.value })
                              }
                              style={{ width: '90px', padding: '4px' }}
                            />
                            <button
                              type="button"
                              onClick={() => handleRepayLoan(item._id)}
                              disabled={account?.status === 'Frozen'}
                            >
                              Repay
                            </button>
                          </div>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Transaction Ledger */}
        <h3>Transaction Ledger</h3>
        {transactions.length === 0 ? (
          <p>No transactions recorded yet.</p>
        ) : (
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
        )}
      </div>
    </div>
  );
}
