const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Stock = require('../models/Stock');
const Holding = require('../models/Holding');
const authMiddleware = require('../middleware/authMiddleware');
const { createToken } = require('../utils/token');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: 'Email already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword });
    const token = createToken(user);

    res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email, walletBalance: user.walletBalance }
    });
  } catch (error) {
    res.status(500).json({ message: 'Register failed', error: error.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    const token = createToken(user);
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, walletBalance: user.walletBalance }
    });
  } catch (error) {
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    const stock = await Stock.findOne({ owner: req.user._id });
    const holdings = await Holding.find({ user: req.user._id }).populate('stock');
    res.json({ user: req.user, stock, holdings });
  } catch (error) {
    res.status(500).json({ message: 'Profile failed', error: error.message });
  }
});

module.exports = router;
