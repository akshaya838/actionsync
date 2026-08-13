const User = require('../models/User');
const generateToken = require('../utils/generateToken');

// POST /api/auth/register
// Anyone can self-register as Member or Organizer — Admin is never selectable here,
// on purpose. The only Admin account is the one seeded directly into MongoDB (see
// README section on database setup); this mirrors the standalone actionsync.html
// demo's rule that Admin access is restricted to one fixed account.
async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (role === 'Admin') {
      return res.status(403).json({ message: 'Admin accounts cannot self-register — ask your administrator for access.' });
    }
    const safeRole = role === 'Organizer' ? 'Organizer' : 'Member';

    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ message: 'An account with this email already exists' });

    const user = await User.create({ name, email, password, role: safeRole });
    res.status(201).json({
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      token: generateToken(user._id),
    });
  } catch (err) { next(err); }
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (!user.isActive) return res.status(403).json({ message: 'This account has been deactivated' });

    res.json({
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      token: generateToken(user._id),
    });
  } catch (err) { next(err); }
}

// GET /api/auth/me
async function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { register, login, me };
