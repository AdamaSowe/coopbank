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

// GET /api/accounts/:accountNumber (Teller/Admin lookup by account number)
router.get('/:accountNumber', protect, authorizeRoles('teller', 'admin'), async (req, res) => {
  try {
    const account = await Account.findOne({ accountNumber: req.params.accountNumber }).populate('userId', 'fullName email phone');
    if (!account) return res.status(404).json({ message: 'Account not found' });
    res.json(account);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
