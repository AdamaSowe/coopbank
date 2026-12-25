const Account = require('../models/Account');

// @desc    Get logged-in customer's account(s)
// @route   GET /api/accounts/my-account
exports.getMyAccount = async (req, res) => {
  try {
    const account = await Account.findOne({ userId: req.user.id }).populate(
      'userId',
      'fullName email phone'
    );
    if (!account) {
      return res.status(404).json({ message: 'Bank account not found' });
    }
    res.json(account);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a Savings or Current account
// @route   POST /api/accounts
exports.createAccount = async (req, res) => {
  try {
    const { userId, accountType } = req.body;
    const targetUserId = userId || req.user.id;

    const accountNumber = '20' + Math.floor(10000000 + Math.random() * 90000000);

    const account = await Account.create({
      accountNumber,
      userId: targetUserId,
      accountType: accountType || 'Savings',
      balance: 0,
      status: 'Active',
    });

    res.status(201).json({ message: 'Account created successfully', account });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all bank accounts (Teller & Admin)
// @route   GET /api/accounts
exports.getAllAccounts = async (req, res) => {
  try {
    const accounts = await Account.find().populate('userId', 'fullName email role');
    res.json(accounts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Freeze or activate an account ('Active' or 'Frozen') (Admin)
// @route   PATCH /api/accounts/:accountNumber/status
exports.updateAccountStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Active', 'Frozen'].includes(status)) {
      return res.status(400).json({ message: "Status must be 'Active' or 'Frozen'" });
    }

    const account = await Account.findOneAndUpdate(
      { accountNumber: req.params.accountNumber },
      { status },
      { new: true, runValidators: true }
    );
    if (!account) {
      return res.status(404).json({ message: 'Account not found' });
    }
    res.json({ message: `Account status updated to ${status}`, account });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
