const express = require('express');
const Loan = require('../models/Loan');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');
const { protect, authorizeRoles } = require('../middleware/auth');
const router = express.Router();

// POST /api/loans/request (Customer requests microloan)
router.post('/request', protect, async (req, res) => {
  try {
    const { amount, purpose, durationMonths } = req.body;
    if (!amount || Number(amount) < 100) {
      return res.status(400).json({ message: 'Minimum loan amount is GMD 100' });
    }

    const account = await Account.findOne({ userId: req.user.id });
    if (!account) return res.status(404).json({ message: 'Customer account not found' });

    const loan = await Loan.create({
      borrowerId: req.user.id,
      accountId: account._id,
      amountRequested: Number(amount),
      purpose,
      durationMonths: Number(durationMonths) || 6,
      status: 'Pending'
    });
    res.status(201).json({ message: 'Microloan request submitted', loan });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/loans/pending (Teller/Admin views pending loans)
router.get('/pending', protect, authorizeRoles('teller', 'admin'), async (req, res) => {
  try {
    const loans = await Loan.find({ status: 'Pending' })
      .populate('borrowerId', 'fullName email')
      .populate('accountId', 'accountNumber');
    res.json(loans);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/loans/:id (Teller/Admin approves or rejects loan)
router.patch('/:id', protect, authorizeRoles('teller', 'admin'), async (req, res) => {
  try {
    const { status } = req.body; // 'Approved' or 'Rejected'
    const loan = await Loan.findById(req.params.id);
    if (!loan) return res.status(404).json({ message: 'Loan not found' });

    loan.status = status;
    await loan.save();

    // Credit customer account if approved
    if (status === 'Approved') {
      const account = await Account.findById(loan.accountId);
      if (account) {
        account.balance += loan.amountRequested;
        await account.save();

        await Transaction.create({
          referenceId: 'LN-' + Date.now(),
          accountId: account._id,
          type: 'Deposit',
          amount: loan.amountRequested,
          balanceAfter: account.balance,
          description: 'Microloan disbursement',
          processedBy: req.user.id
        });
      }
    }

    res.json({ message: `Loan ${status}`, loan });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
