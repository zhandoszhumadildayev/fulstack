const express = require('express');
const Stock = require('../models/Stock');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authMiddleware, async (req, res) => {
  const stocks = await Stock.find().populate('owner', 'name email');
  res.json(stocks);
});

router.post('/', authMiddleware, async (req, res) => {
  try {
    const { ticker, name, price } = req.body;
    if (!ticker || !name || !price) return res.status(400).json({ message: 'Ticker, name and price are required' });

    const alreadyOwns = await Stock.findOne({ owner: req.user._id });
    if (alreadyOwns) return res.status(409).json({ message: 'You can create only one stock' });

    const stock = await Stock.create({
      ticker: ticker.replace('$', '').toUpperCase(),
      name,
      price: Number(price),
      owner: req.user._id
    });

    res.status(201).json(stock);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'Ticker already exists' });
    res.status(500).json({ message: 'Create stock failed', error: error.message });
  }
});

router.patch('/:id/price', authMiddleware, async (req, res) => {
  try {
    const { price } = req.body;
    const stock = await Stock.findById(req.params.id);
    if (!stock) return res.status(404).json({ message: 'Stock not found' });

    if (stock.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only owner can update stock price' });
    }

    stock.price = Number(price);
    await stock.save();

    req.broadcastTickerUpdate({ ticker: stock.ticker, price: stock.price });
    res.json(stock);
  } catch (error) {
    res.status(500).json({ message: 'Update price failed', error: error.message });
  }
});

module.exports = router;
