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

    if (account.status !== 'Active') {
      return res.status(403).json({ message: 'Cannot request a loan with a Frozen account' });
    }

    const loan = await Loan.create({
      borrowerId: req.user.id,
      accountId: account._id,
      amountRequested: Number(amount),
      purpose,
      durationMonths: Number(durationMonths) || 6,
      status: 'Pending',
    });

    res.status(201).json({ message: 'Microloan request submitted', loan });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/loans/my-loans (Customer views their own loan applications & statuses)
router.get('/my-loans', protect, async (req, res) => {
  try {
    const loans = await Loan.find({ borrowerId: req.user.id }).sort({ createdAt: -1 });
    res.json(loans);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/loans/:id/repay (Customer repays an Approved loan from account balance)
router.post('/:id/repay', protect, async (req, res) => {
  try {
    const repayAmount = Number(req.body.amount);
    if (!repayAmount || repayAmount < 1) {
      return res.status(400).json({ message: 'Repayment amount must be at least GMD 1' });
    }

    const loan = await Loan.findOne({ _id: req.params.id, borrowerId: req.user.id });
    if (!loan) return res.status(404).json({ message: 'Loan not found' });

    if (loan.status !== 'Approved') {
      return res.status(400).json({ message: 'Only Approved loans can be repaid' });
    }

    const totalDue = loan.amountRequested + (loan.amountRequested * loan.interestRate) / 100;
    const remainingDue = Number((totalDue - loan.amountRepaid).toFixed(2));

    if (repayAmount > remainingDue) {
      return res.status(400).json({
        message: `Amount exceeds remaining loan balance of GMD ${remainingDue}`,
      });
    }

    const account = await Account.findById(loan.accountId);
    if (!account) return res.status(404).json({ message: 'Account not found' });
    if (account.status !== 'Active') {
      return res.status(403).json({ message: 'Your account is Frozen' });
    }
    if (account.balance < repayAmount) {
      return res.status(400).json({ message: 'Insufficient account balance for repayment' });
    }

    account.balance -= repayAmount;
    await account.save();

    loan.amountRepaid = Number((loan.amountRepaid + repayAmount).toFixed(2));
    if (loan.amountRepaid >= totalDue) {
      loan.status = 'Paid';
    }
    await loan.save();

    await Transaction.create({
      referenceId: 'RPY-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900),
      accountId: account._id,
      type: 'Withdrawal',
      amount: repayAmount,
      balanceAfter: account.balance,
      description: `Loan repayment (${loan.purpose})`,
      processedBy: req.user.id,
    });

    res.json({
      message:
        loan.status === 'Paid'
          ? 'Congratulations! Your loan is fully Paid.'
          : `Repayment of GMD ${repayAmount} recorded.`,
      loan,
      balance: account.balance,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/loans/pending (Admin ONLY views pending loans)
router.get('/pending', protect, authorizeRoles('admin'), async (req, res) => {
  try {
    const loans = await Loan.find({ status: 'Pending' })
      .populate('borrowerId', 'fullName email')
      .populate('accountId', 'accountNumber');
    res.json(loans);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/loans/:id (Admin ONLY approves or rejects loan)
router.patch('/:id', protect, authorizeRoles('admin'), async (req, res) => {
  try {
    const { status } = req.body;

    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: "Status must be 'Approved' or 'Rejected'" });
    }

    const loan = await Loan.findById(req.params.id);
    if (!loan) return res.status(404).json({ message: 'Loan not found' });

    if (loan.status !== 'Pending') {
      return res.status(400).json({ message: `Loan is already ${loan.status}` });
    }

    if (status === 'Approved') {
      const account = await Account.findById(loan.accountId);
      if (!account) {
        return res.status(404).json({ message: 'Customer account not found' });
      }
      if (account.status !== 'Active') {
        return res.status(403).json({ message: 'Customer account is Frozen' });
      }

      account.balance += loan.amountRequested;
      await account.save();

      await Transaction.create({
        referenceId: 'LN-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900),
        accountId: account._id,
        type: 'Deposit',
        amount: loan.amountRequested,
        balanceAfter: account.balance,
        description: 'Microloan disbursement',
        processedBy: req.user.id,
      });
    }

    loan.status = status;
    await loan.save();

    res.json({ message: `Loan ${status}`, loan });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
