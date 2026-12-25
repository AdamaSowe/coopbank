const Loan = require('../models/loan');
const Account = require('../models/account');
const Transaction = require('../models/transaction');

// @desc    Apply for a loan (Customer)
// @route   POST /api/loans/apply
exports.applyLoan = async (req, res) => {
  try {
    const { amountRequested, durationMonths, purpose } = req.body;
    const requested = Number(amountRequested);

    if (!requested || requested < 100) {
      return res.status(400).json({ message: 'Minimum loan amount is 100' });
    }
    if (!purpose) {
      return res.status(400).json({ message: 'Loan purpose is required' });
    }

    const account = await Account.findOne({ userId: req.user.id });
    if (!account) {
      return res.status(404).json({ message: 'Customer bank account not found' });
    }

    const loan = await Loan.create({
      borrowerId: req.user.id,
      accountId: account._id,
      amountRequested: requested,
      interestRate: 5,
      durationMonths: Number(durationMonths) || 12,
      purpose,
      status: 'Pending',
    });

    res.status(201).json({ message: 'Loan application submitted', loan });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get logged-in customer's loans
// @route   GET /api/loans/my-loans
exports.getMyLoans = async (req, res) => {
  try {
    const loans = await Loan.find({ borrowerId: req.user.id })
      .populate('accountId', 'accountNumber accountType')
      .sort({ createdAt: -1 });
    res.json(loans);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all loans (Teller & Admin)
// @route   GET /api/loans
exports.getAllLoans = async (req, res) => {
  try {
    const loans = await Loan.find()
      .populate('borrowerId', 'fullName email phone')
      .populate('accountId', 'accountNumber balance')
      .sort({ createdAt: -1 });
    res.json(loans);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve a pending loan and disburse funds (Teller or Admin)
// @route   PUT /api/loans/:id/approve
exports.approveLoan = async (req, res) => {
  try {
    const loan = await Loan.findById(req.params.id);
    if (!loan) {
      return res.status(404).json({ message: 'Loan application not found' });
    }
    if (loan.status !== 'Pending') {
      return res.status(400).json({ message: `Loan is already ${loan.status}` });
    }

    // Look up account via loan.accountId (or fallback to loan.borrowerId)
    const account = loan.accountId
      ? await Account.findById(loan.accountId)
      : await Account.findOne({ userId: loan.borrowerId });

    if (!account) {
      return res.status(404).json({ message: 'Customer account not found' });
    }
    if (account.status !== 'Active') {
      return res.status(403).json({ message: 'Customer account is Frozen' });
    }

    // Disburse amountRequested into customer's account
    account.balance += loan.amountRequested;
    await account.save();

    loan.status = 'Approved';
    await loan.save();

    // Log disbursement using valid Transaction enum ('Deposit')
    await Transaction.create({
      referenceId: 'LN-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900),
      accountId: account._id,
      type: 'Deposit',
      amount: loan.amountRequested,
      balanceAfter: account.balance,
      description: `Loan disbursement (${loan.purpose})`,
      processedBy: req.user.id,
    });

    res.json({
      message: 'Loan approved and funds disbursed',
      loan,
      newBalance: account.balance,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reject a pending loan (Teller or Admin)
// @route   PUT /api/loans/:id/reject
exports.rejectLoan = async (req, res) => {
  try {
    const loan = await Loan.findById(req.params.id);
    if (!loan) {
      return res.status(404).json({ message: 'Loan application not found' });
    }
    if (loan.status !== 'Pending') {
      return res.status(400).json({ message: `Loan is already ${loan.status}` });
    }

    loan.status = 'Rejected';
    await loan.save();

    res.json({ message: 'Loan application rejected', loan });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Repay an approved loan from customer account (Customer)
// @route   POST /api/loans/:id/repay
exports.repayLoan = async (req, res) => {
  try {
    const repaymentAmount = Number(req.body.amount);
    if (!repaymentAmount || repaymentAmount < 1) {
      return res.status(400).json({ message: 'Repayment amount must be at least 1' });
    }

    const loan = await Loan.findById(req.params.id);
    if (!loan) {
      return res.status(404).json({ message: 'Loan not found' });
    }
    if (loan.status !== 'Approved') {
      return res.status(400).json({ message: 'Only Approved loans can be repaid' });
    }

    const totalDue =
      loan.amountRequested + (loan.amountRequested * loan.interestRate) / 100;
    const remainingDue = totalDue - loan.amountRepaid;

    if (repaymentAmount > remainingDue) {
      return res.status(400).json({
        message: `Repayment exceeds remaining balance of ${remainingDue}`,
      });
    }

    const account = await Account.findById(loan.accountId);
    if (!account || account.balance < repaymentAmount) {
      return res.status(400).json({ message: 'Insufficient account balance' });
    }

    account.balance -= repaymentAmount;
    await account.save();

    loan.amountRepaid += repaymentAmount;
    if (loan.amountRepaid >= totalDue) {
      loan.status = 'Paid';
    }
    await loan.save();

    await Transaction.create({
      referenceId: 'RPY-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900),
      accountId: account._id,
      type: 'Withdrawal',
      amount: repaymentAmount,
      balanceAfter: account.balance,
      description: `Loan repayment (${loan.purpose})`,
      processedBy: req.user.id,
    });

    res.json({
      message: loan.status === 'Paid' ? 'Loan fully paid!' : 'Repayment recorded',
      loan,
      newBalance: account.balance,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
