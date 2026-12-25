import api from '../services/api';

export default function LoanApprovalTable({ loans, onDecisionSuccess, onMessage }) {
  const handleDecision = async (loanId, status) => {
    try {
      const { data } = await api.patch(`/loans/${loanId}`, { status });
      onMessage(data.message || `Loan ${status}`);
      if (onDecisionSuccess) onDecisionSuccess();
    } catch (err) {
      onMessage(err.response?.data?.message || 'Failed to update loan');
    }
  };

  if (!loans || loans.length === 0) {
    return <p>No pending microloan applications.</p>;
  }

  return (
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
        {loans.map((loan) => (
          <tr key={loan._id}>
            <td>{loan.borrowerId?.fullName || 'N/A'}</td>
            <td>{loan.accountId?.accountNumber || 'N/A'}</td>
            <td>GMD {loan.amountRequested}</td>
            <td>{loan.durationMonths} months</td>
            <td>{loan.purpose}</td>
            <td>
              <button
                onClick={() => handleDecision(loan._id, 'Approved')}
                style={{ marginRight: '6px', backgroundColor: '#16a34a', color: '#fff', border: 'none', padding: '5px 10px', cursor: 'pointer' }}
              >
                Approve
              </button>
              <button
                onClick={() => handleDecision(loan._id, 'Rejected')}
                style={{ backgroundColor: '#dc2626', color: '#fff', border: 'none', padding: '5px 10px', cursor: 'pointer' }}
              >
                Reject
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
