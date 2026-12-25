import { useState } from 'react';
import api from '../services/api';

export default function TransferForm({ account, onTransferSuccess, onMessage }) {
  const [toAccountNumber, setToAccountNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!account) return;

    setLoading(true);
    try {
      const { data } = await api.post('/transactions/transfer', {
        fromAccountNumber: account.accountNumber,
        toAccountNumber: toAccountNumber.trim(),
        amount: Number(amount),
      });
      onMessage(data.message || 'Transfer completed');
      setToAccountNumber('');
      setAmount('');
      if (onTransferSuccess) onTransferSuccess();
    } catch (err) {
      onMessage(err.response?.data?.message || 'Transfer failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ border: '1px solid #ccc', padding: '15px' }}>
      <h3>Transfer Funds</h3>
      <input
        type="text"
        placeholder="Recipient Account Number"
        value={toAccountNumber}
        required
        onChange={(e) => setToAccountNumber(e.target.value)}
        style={{ display: 'block', width: '90%', marginBottom: '10px', padding: '6px' }}
      />
      <input
        type="number"
        min="1"
        placeholder="Amount (GMD)"
        value={amount}
        required
        onChange={(e) => setAmount(e.target.value)}
        style={{ display: 'block', width: '90%', marginBottom: '10px', padding: '6px' }}
      />
      <button type="submit" disabled={loading || account?.status === 'Frozen'}>
        {loading ? 'Sending...' : 'Send Money'}
      </button>
    </form>
  );
}
