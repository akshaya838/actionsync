const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const User = require('../models/User');
const Meeting = require('../models/Meeting');
const router = express.Router();

router.use(protect, authorize('Admin'));

router.get('/users', async (req, res, next) => {
  try {
    const { q } = req.query;
    const filter = q ? { $or: [{ name: new RegExp(q, 'i') }, { email: new RegExp(q, 'i') }] } : {};
    res.json(await User.find(filter).select('-password'));
  } catch (err) { next(err); }
});

router.put('/users/:id/status', async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: req.body.isActive }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) { next(err); }
});

router.get('/meetings', async (req, res, next) => {
  try { res.json(await Meeting.find().sort({ date: -1 })); } catch (err) { next(err); }
});

module.exports = router;
