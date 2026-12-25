const Account = require('../models/account');
const Transaction = require('../models/transaction');

const makeRef = () =>
  'TXN-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900);

// @desc    Cash deposit at counter (Teller or Admin)
// @route   POST /api/transactions/deposit
exports.deposit = async (req, res) => {
  try {
    const { accountNumber, amount, description } = req.body;
    const depositAmount = Number(amount);

    if (!depositAmount || depositAmount < 1) {
      return res.status(400).json({ message: 'Deposit amount must be at least 1' });
    }

    const account = await Account.findOne({ accountNumber });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }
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
      description: description || 'Cash deposit at counter',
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
};

// @desc    Cash withdrawal at counter (Teller or Admin)
// @route   POST /api/transactions/withdraw
exports.withdraw = async (req, res) => {
  try {
    const { accountNumber, amount, description } = req.body;
    const withdrawAmount = Number(amount);

    if (!withdrawAmount || withdrawAmount < 1) {
      return res.status(400).json({ message: 'Withdrawal amount must be at least 1' });
    }

    const account = await Account.findOne({ accountNumber });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }
    if (account.status !== 'Active') {
      return res.status(403).json({ message: 'Account is Frozen' });
    }
    if (account.balance < withdrawAmount) {
      return res.status(400).json({ message: 'Insufficient balance' });
    }

    account.balance -= withdrawAmount;
    await account.save();

    const txn = await Transaction.create({
      referenceId: makeRef(),
      accountId: account._id,
      type: 'Withdrawal',
      amount: withdrawAmount,
      balanceAfter: account.balance,
      description: description || 'Cash withdrawal at counter',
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
};

// @desc    Account-to-account transfer (Customer)
// @route   POST /api/transactions/transfer
exports.transfer = async (req, res) => {
  try {
    const { toAccountNumber, amount, description } = req.body;
    const transferAmount = Number(amount);

    if (!transferAmount || transferAmount < 1) {
      return res.status(400).json({ message: 'Transfer amount must be at least 1' });
    }

    const senderAccount = await Account.findOne({ userId: req.user.id });
    if (!senderAccount) {
      return res.status(404).json({ message: 'Sender account not found' });
    }
    if (senderAccount.status !== 'Active') {
      return res.status(403).json({ message: 'Your account is Frozen' });
    }
    if (senderAccount.accountNumber === toAccountNumber) {
      return res.status(400).json({ message: 'Cannot transfer to your own account' });
    }
    if (senderAccount.balance < transferAmount) {
      return res.status(400).json({ message: 'Insufficient funds' });
    }

    const recipientAccount = await Account.findOne({ accountNumber: toAccountNumber });
    if (!recipientAccount) {
      return res.status(404).json({ message: 'Recipient account not found' });
    }
    if (recipientAccount.status !== 'Active') {
      return res.status(403).json({ message: 'Recipient account is Frozen' });
    }

    senderAccount.balance -= transferAmount;
    recipientAccount.balance += transferAmount;
    await senderAccount.save();
    await recipientAccount.save();

    const sharedRef = makeRef();

    // Uses valid enum 'Transfer'
    const debitTxn = await Transaction.create({
      referenceId: sharedRef + '-DR',
      accountId: senderAccount._id,
      type: 'Transfer',
      amount: transferAmount,
      balanceAfter: senderAccount.balance,
      description: description || `Transfer sent to ${toAccountNumber}`,
      processedBy: req.user.id,
    });

    await Transaction.create({
      referenceId: sharedRef + '-CR',
      accountId: recipientAccount._id,
      type: 'Transfer',
      amount: transferAmount,
      balanceAfter: recipientAccount.balance,
      description: description || `Transfer received from ${senderAccount.accountNumber}`,
      processedBy: req.user.id,
    });

    res.status(201).json({
      message: 'Transfer completed successfully',
      balance: senderAccount.balance,
      transaction: debitTxn,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get transaction history for logged-in customer
// @route   GET /api/transactions/my-history
exports.getMyTransactions = async (req, res) => {
  try {
    const account = await Account.findOne({ userId: req.user.id });
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    const transactions = await Transaction.find({ accountId: account._id }).sort({
      createdAt: -1,
    });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
