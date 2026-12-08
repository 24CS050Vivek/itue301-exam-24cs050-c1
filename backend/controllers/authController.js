const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role });

// POST /api/v1/auth/register  (public, role is ALWAYS patient: any client-sent role is ignored)
exports.register = async (req, res) => {
  const { name, email, password, phone } = req.body || {};

  if (!password || String(password).length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
  }

  const hash = await bcrypt.hash(String(password), 10);
  const user = await User.create({ name, email, password: hash, phone, role: 'patient' });

  res.status(201).json({ success: true, message: 'Registration successful', user: publicUser(user) });
};

// POST /api/v1/auth/login  (public)
exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  // password is select:false, so ask for it explicitly
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  const ok = user && (await bcrypt.compare(String(password), user.password));
  if (!ok) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ success: true, token, user: publicUser(user) });
};
