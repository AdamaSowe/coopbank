const express = require('express');
const Account = require('../models/Account');
const { protect, authorizeRoles } = require('../middleware/auth');
const router = express.Router();

// GET /api/accounts/me (Customer gets their own account)
router.get('/me', protect, async (req, res) => {
  try {
    const account = await Account.findOne({ userId: req.user.id });
    if (!account) return res.status(404).json({ message: 'Account not found' });
    res.json(account);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/accounts (Teller/Admin gets all customer accounts only)
router.get('/', protect, authorizeRoles('teller', 'admin'), async (req, res) => {
  try {
    const accounts = await Account.find()
      .populate('userId', 'fullName email phone role')
      .sort({ createdAt: -1 });

    const customerAccounts = accounts.filter(
      (acc) => acc.userId && acc.userId.role === 'customer'
    );

    res.json(customerAccounts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/accounts/:accountNumber (Teller/Admin lookup by account number)
router.get('/:accountNumber', protect, authorizeRoles('teller', 'admin'), async (req, res) => {
  try {
    const account = await Account.findOne({
      accountNumber: req.params.accountNumber,
    }).populate('userId', 'fullName email phone');
    if (!account) return res.status(404).json({ message: 'Account not found' });
    res.json(account);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/accounts/:accountNumber/status (Admin freezes or activates an account)
router.patch('/:accountNumber/status', protect, authorizeRoles('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Active', 'Frozen'].includes(status)) {
      return res.status(400).json({ message: "Status must be 'Active' or 'Frozen'" });
    }

    const account = await Account.findOneAndUpdate(
      { accountNumber: req.params.accountNumber },
      { status },
      { new: true, runValidators: true }
    ).populate('userId', 'fullName email phone');

    if (!account) return res.status(404).json({ message: 'Account not found' });

    res.json({
      message: `Account ${account.accountNumber} is now ${account.status}`,
      account,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
