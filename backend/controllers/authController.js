const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Account = require('../models/Account');

// @desc    Register a new user & auto-create Savings account for customers
// @route   POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { fullName, email, password, phone, nationalId, role } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userRole = role || 'customer';

    const user = await User.create({
      fullName,
      email,
      password: hashedPassword,
      phone,
      nationalId,
      role: userRole,
    });

    let accountNumber = null;

    if (userRole === 'customer') {
      accountNumber = '20' + Math.floor(10000000 + Math.random() * 90000000);
      await Account.create({
        accountNumber,
        userId: user._id,
        accountType: 'Savings',
        balance: 0,
        status: 'Active',
      });
    }

    res.status(201).json({
      message: 'Registration successful',
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
      accountNumber,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Authenticate user & return JWT token
// @route   POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
