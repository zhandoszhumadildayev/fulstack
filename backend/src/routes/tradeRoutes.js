const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Stock = require('../models/Stock');
const Holding = require('../models/Holding');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/buy', authMiddleware, async (req, res) => {
  const session = await mongoose.startSession();
  try {
    const { stockId, shares } = req.body;
    const amount = Number(shares);
    if (!stockId || amount <= 0) return res.status(400).json({ message: 'Valid stockId and shares are required' });

    let result;
    await session.withTransaction(async () => {
      const stock = await Stock.findById(stockId).session(session);
      if (!stock) throw new Error('Stock not found');

      const user = await User.findById(req.user._id).session(session);
      const cost = stock.price * amount;
      if (user.walletBalance < cost) throw new Error('Not enough wallet balance');

      user.walletBalance -= cost;
      await user.save({ session });

      const holding = await Holding.findOneAndUpdate(
        { user: user._id, stock: stock._id },
        { $inc: { shares: amount } },
        { new: true, upsert: true, session }
      ).populate('stock');

      result = { user, holding, cost };
    });

    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  } finally {
    session.endSession();
  }
});

router.post('/sell', authMiddleware, async (req, res) => {
  const session = await mongoose.startSession();
  try {
    const { stockId, shares } = req.body;
    const amount = Number(shares);
    if (!stockId || amount <= 0) return res.status(400).json({ message: 'Valid stockId and shares are required' });

    let result;
    await session.withTransaction(async () => {
      const stock = await Stock.findById(stockId).session(session);
      if (!stock) throw new Error('Stock not found');

      const user = await User.findById(req.user._id).session(session);
      const holding = await Holding.findOne({ user: user._id, stock: stock._id }).session(session);
      if (!holding || holding.shares < amount) throw new Error('Not enough shares');

      holding.shares -= amount;
      await holding.save({ session });

      const revenue = stock.price * amount;
      user.walletBalance += revenue;
      await user.save({ session });

      result = { user, holding, revenue };
    });

    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  } finally {
    session.endSession();
  }
});

module.exports = router;
