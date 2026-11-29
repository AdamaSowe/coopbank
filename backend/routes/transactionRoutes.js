const express = require('express');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');
const { protect, authorizeRoles } = require('../middleware/auth');
const router = express.Router();
const makeRef = () => 'TXN-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900);
// POST /api/transactions/deposit (Teller or Admin)
router.post('/deposit', protect, authorizeRoles('teller', 'admin'), async (req, res) => {
 try {
 const { accountNumber, amount } = req.body;
 if (!amount || amount <= 0) return res.status(400).json({ message: 'Invalid deposit amount' });
 const account = await Account.findOne({ accountNumber });
 if (!account) return res.status(404).json({ message: 'Account not found' });
 account.balance += Number(amount);
 await account.save();
 const txn = await Transaction.create({
 referenceId: makeRef(),
 accountId: account._id,
 type: 'Deposit',
 amount: Number(amount),
 balanceAfter: account.balance,
 description: 'Cash deposit at counter',
 processedBy: req.user.id
 });
 res.status(201).json({ message: 'Deposit successful', balance: account.balance, transaction:
txn });
 } catch (error) {
 res.status(500).json({ message: error.message });
 }
});

// POST /api/transactions/withdraw (Teller or Admin)
router.post('/withdraw', protect, authorizeRoles('teller', 'admin'), async (req, res) => {
 try {
 const { accountNumber, amount } = req.body;
 if (!amount || amount <= 0) return res.status(400).json({ message: 'Invalid withdrawal amount' });
 const account = await Account.findOne({ accountNumber });
 if (!account) return res.status(404).json({ message: 'Account not found' });
 if (account.balance < amount) return res.status(400).json({ message: 'Insufficient funds' });
 account.balance -= Number(amount);
 await account.save();
 const txn = await Transaction.create({
 referenceId: makeRef(),
 accountId: account._id,
 type: 'Withdrawal',
 amount: Number(amount),
 balanceAfter: account.balance,
 description: 'Cash withdrawal at counter',
 processedBy: req.user.id
 });
 res.status(201).json({ message: 'Withdrawal successful', balance: account.balance, transaction:
txn });
 } catch (error) {
 res.status(500).json({ message: error.message });
 }
});

// POST /api/transactions/transfer (Customer)
router.post('/transfer', protect, async (req, res) => {
 try {
 const { fromAccountNumber, toAccountNumber, amount } = req.body;
 if (!amount || amount <= 0) return res.status(400).json({ message: 'Invalid transfer amount' });
 if (fromAccountNumber === toAccountNumber) {
 return res.status(400).json({ message: 'Cannot transfer to the same account' });
 }
 const sender = await Account.findOne({ accountNumber: fromAccountNumber, userId:
req.user.id });
 const receiver = await Account.findOne({ accountNumber: toAccountNumber });
 if (!sender || !receiver) return res.status(404).json({ message: 'Account not found' });
 if (sender.balance < amount) return res.status(400).json({ message: 'Insufficient balance' });
 sender.balance -= Number(amount);
 receiver.balance += Number(amount);
 await sender.save();
 await receiver.save();
 const debitTxn = await Transaction.create({
 referenceId: makeRef(),
 accountId: sender._id,
 type: 'Transfer',
 amount: Number(amount),
 balanceAfter: sender.balance,
 description: `Transfer to ${toAccountNumber}`,
 processedBy: req.user.id
 });

 await Transaction.create({
 referenceId: makeRef(),
 accountId: receiver._id,
 type: 'Transfer',
 amount: Number(amount),
 balanceAfter: receiver.balance,
 description: `Transfer from ${fromAccountNumber}`,
 processedBy: req.user.id
 });
 res.status(201).json({ message: 'Transfer completed', balance: sender.balance, receipt:
debitTxn });
 } catch (error) {
 res.status(500).json({ message: error.message });
 }
});
// GET /api/transactions/history/:accountId
router.get('/history/:accountId', protect, async (req, res) => {
 try {
 const transactions = await Transaction.find({ accountId:
req.params.accountId }).sort({ createdAt: -1 });
 res.json(transactions);
 } catch (error) {
 res.status(500).json({ message: error.message });
 }
});
module.exports = router;