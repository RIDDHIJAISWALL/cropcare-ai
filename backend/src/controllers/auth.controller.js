const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// ─── Register ────────────────────────────────────────────────
async function register(req, res) {
  try {
    const { name, email, password, role, securityQuestion, securityAnswer } = req.body;

    // Check if user exists
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: "Email already registered." });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    // We allow passing role if needed (e.g. for creating the first Admin)
    const userRole = role === 'Admin' ? 'Admin' : 'Farmer';
    
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: userRole,
      securityQuestion: securityQuestion || 'What is your favorite color?',
      securityAnswer: (securityAnswer || 'green').toLowerCase()
    });

    // Generate token
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.status(201).json({
      message: "Registration successful!",
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: "Registration failed." });
  }
}

// ─── Login ───────────────────────────────────────────────────
async function login(req, res) {
  try {
    const { email, password, role } = req.body; // Role selected on frontend (Admin or Farmer)

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    // Verify role matches what they selected on the frontend
    if (role && user.role !== role) {
      return res.status(403).json({ error: `Access denied. You are not an ${role}.` });
    }

    // Verify password
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    // Generate token
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      message: "Login successful!",
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed." });
  }
}

// ─── Get Profile ─────────────────────────────────────────────
async function getProfile(req, res) {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json({ user });
  } catch (err) {
    console.error("Profile error:", err);
    res.status(500).json({ error: "Failed to fetch profile." });
  }
}

async function changePassword(req, res) {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await User.findByIdAndUpdate(req.user.id, { password: hashedPassword });

    res.json({ message: "Password updated successfully!" });
  } catch (err) {
    console.error("Change password error:", err);
    res.status(500).json({ error: "Failed to update password." });
  }
}

// ─── Forgot Password (Get Security Question) ─────────────────
async function getSecurityQuestion(req, res) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: "No account found with this email." });
    }

    res.json({ question: user.securityQuestion });
  } catch (err) {
    console.error("Get security question error:", err);
    res.status(500).json({ error: "Failed to process request." });
  }
}

// ─── Reset Password (Verify Answer & Change) ─────────────────
async function resetPassword(req, res) {
  try {
    const { email, securityAnswer, newPassword } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ error: "No account found with this email." });
    }

    if (user.securityAnswer !== securityAnswer.toLowerCase().trim()) {
      return res.status(400).json({ error: "Incorrect security answer." });
    }

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    res.json({ message: "Password reset successful! You can now login." });
  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({ error: "Failed to reset password." });
  }
}

module.exports = { register, login, getProfile, changePassword, getSecurityQuestion, resetPassword };
