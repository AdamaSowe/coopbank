const express = require('express');
const Account = require('../models/account');
const Transaction = require('../models/transaction');
const { protect, authorizeRoles } = require('../middleware/auth');
const router = express.Router();

const makeRef = () =>
  'TXN-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900);

// POST /api/transactions/deposit (Teller or Admin)
router.post('/deposit', protect, authorizeRoles('teller', 'admin'), async (req, res) => {
  try {
    const { accountNumber, amount } = req.body;
    const depositAmount = Number(amount);

    if (!depositAmount || depositAmount < 1) {
      return res.status(400).json({ message: 'Invalid deposit amount' });
    }

    const account = await Account.findOne({ accountNumber });
    if (!account) return res.status(404).json({ message: 'Account not found' });

    // Fix: Block deposits to Frozen accounts
    if (account.status !== 'Active') {
      return res.status(403).json({ message: 'Account is Frozen' });
    }

    account.balance += depositAmount;
    await account.save();

    const txn = await Transaction.create({
      referenceId: makeRef(),
      accountId: account._id,
      type: 'Deposit',
      amount: depositAmount,
      balanceAfter: account.balance,
      description: 'Cash deposit at counter',
      processedBy: req.user.id,
    });

    res.status(201).json({
      message: 'Deposit successful',
      balance: account.balance,
      transaction: txn,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/transactions/withdraw (Teller or Admin)
router.post('/withdraw', protect, authorizeRoles('teller', 'admin'), async (req, res) => {
  try {
    const { accountNumber, amount } = req.body;
    const withdrawAmount = Number(amount);

    if (!withdrawAmount || withdrawAmount < 1) {
      return res.status(400).json({ message: 'Invalid withdrawal amount' });
    }

    const account = await Account.findOne({ accountNumber });
    if (!account) return res.status(404).json({ message: 'Account not found' });

    // Fix: Block withdrawals from Frozen accounts
    if (account.status !== 'Active') {
      return res.status(403).json({ message: 'Account is Frozen' });
    }

    if (account.balance < withdrawAmount) {
      return res.status(400).json({ message: 'Insufficient funds' });
    }

    account.balance -= withdrawAmount;
    await account.save();

    const txn = await Transaction.create({
      referenceId: makeRef(),
      accountId: account._id,
      type: 'Withdrawal',
      amount: withdrawAmount,
      balanceAfter: account.balance,
      description: 'Cash withdrawal at counter',
      processedBy: req.user.id,
    });

    res.status(201).json({
      message: 'Withdrawal successful',
      balance: account.balance,
      transaction: txn,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/transactions/transfer (Customer)
router.post('/transfer', protect, async (req, res) => {
  try {
    const { fromAccountNumber, toAccountNumber, amount } = req.body;
    const transferAmount = Number(amount);

    if (!transferAmount || transferAmount < 1) {
      return res.status(400).json({ message: 'Invalid transfer amount' });
    }

    // Fix: Look up by fromAccountNumber if provided, otherwise default to user's account
    const senderQuery = fromAccountNumber
      ? { accountNumber: fromAccountNumber, userId: req.user.id }
      : { userId: req.user.id };

    const sender = await Account.findOne(senderQuery);
    if (!sender) {
      return res.status(404).json({ message: 'Sender account not found' });
    }

    // Fix: Prevent transfer to the exact same account (while allowing Savings <-> Current)
    if (sender.accountNumber === toAccountNumber) {
      return res.status(400).json({ message: 'Cannot transfer to the same account' });
    }

    // Fix: Block transfers if sender account is Frozen
    if (sender.status !== 'Active') {
      return res.status(403).json({ message: 'Your account is Frozen' });
    }

    if (sender.balance < transferAmount) {
      return res.status(400).json({ message: 'Insufficient balance' });
    }

    const receiver = await Account.findOne({ accountNumber: toAccountNumber });
    if (!receiver) {
      return res.status(404).json({ message: 'Recipient account not found' });
    }

    // Fix: Block transfers if recipient account is Frozen
    if (receiver.status !== 'Active') {
      return res.status(403).json({ message: 'Recipient account is Frozen' });
    }

    sender.balance -= transferAmount;
    receiver.balance += transferAmount;
    await sender.save();
    await receiver.save();

    const debitTxn = await Transaction.create({
      referenceId: makeRef(),
      accountId: sender._id,
      type: 'Transfer',
      amount: transferAmount,
      balanceAfter: sender.balance,
      description: `Transfer to ${toAccountNumber}`,
      processedBy: req.user.id,
    });

    await Transaction.create({
      referenceId: makeRef(),
      accountId: receiver._id,
      type: 'Transfer',
      amount: transferAmount,
      balanceAfter: receiver.balance,
      description: `Transfer from ${sender.accountNumber}`,
      processedBy: req.user.id,
    });

    res.status(201).json({
      message: 'Transfer completed',
      balance: sender.balance,
      receipt: debitTxn,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/transactions/history/:accountId
router.get('/history/:accountId', protect, async (req, res) => {
  try {
    const transactions = await Transaction.find({
      accountId: req.params.accountId,
    }).sort({ createdAt: -1 });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
