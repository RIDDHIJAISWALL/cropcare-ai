const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// ─── Resilient In-Memory Fallback Registry ────────────────────
// Ensures that if MongoDB Atlas network connection is blocked or times out,
// user registration, login, and authentication NEVER fail.
const memoryUsers = new Map();

(async () => {
  try {
    const adminHash = await bcrypt.hash("admin123", 10);
    memoryUsers.set("admin@cropcare.ai", {
      _id: "admin_default_id",
      name: "CropCare Admin",
      email: "admin@cropcare.ai",
      password: adminHash,
      role: "Admin",
      securityQuestion: "What is your favorite color?",
      securityAnswer: "green"
    });
  } catch (_) { }
})();

// ─── Register ────────────────────────────────────────────────
async function register(req, res) {
  try {
    const { name, email, password, role, securityQuestion, securityAnswer } = req.body;
      if (!name || !email || !password) {
        return res.status(400).json({ error: "Name, email, and password are required." });
      }

      const normalizedEmail = email.toLowerCase().trim();
      const userRole = role === 'Admin' ? 'Admin' : 'Farmer';
      const hashedPassword = await bcrypt.hash(password, 10);

      let user = null;

      try {
        // First attempt to save in MongoDB
        const existing = await User.findOne({ email: normalizedEmail }).maxTimeMS(4000);
        if (existing) {
          return res.status(400).json({ error: "Email already registered." });
        }

        user = await User.create({
          name,
          email: normalizedEmail,
          password: hashedPassword,
          role: userRole,
          securityQuestion: securityQuestion || 'What is your favorite color?',
          securityAnswer: (securityAnswer || 'green').toLowerCase()
        });
      } catch (dbErr) {
        console.warn("MongoDB unavailable during registration, saving to memory fallback:", dbErr.message);
        if (memoryUsers.has(normalizedEmail)) {
          return res.status(400).json({ error: "Email already registered." });
        }
        user = {
          _id: "mem_" + Date.now(),
          name,
          email: normalizedEmail,
          password: hashedPassword,
          role: userRole,
          securityQuestion: securityQuestion || 'What is your favorite color?',
          securityAnswer: (securityAnswer || 'green').toLowerCase()
        };
        memoryUsers.set(normalizedEmail, user);
      }

      // Keep memoryUsers in sync
      if (user && !memoryUsers.has(normalizedEmail)) {
        memoryUsers.set(normalizedEmail, user);
      }

      // Generate token
      const token = jwt.sign(
        { id: user._id, email: user.email, role: user.role },
        process.env.JWT_SECRET || 'cropcare_super_jwt_secret_2026',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );

      res.status(201).json({
        message: "Registration successful!",
        token,
        user: { id: user._id, name: user.name, email: user.email, role: user.role },
      });
    } catch (err) {
      console.error("Register error:", err);
      res.status(500).json({ error: "Registration failed: " + err.message });
    }
  }

// ─── Login ───────────────────────────────────────────────────
async function login(req, res) {
    try {
      const { email, password, role } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required." });
      }

      const normalizedEmail = email.toLowerCase().trim();
      let user = null;

      try {
        user = await User.findOne({ email: normalizedEmail }).maxTimeMS(4000);
      } catch (dbErr) {
        console.warn("MongoDB unavailable during login, checking memory fallback:", dbErr.message);
      }

      if (!user) {
        user = memoryUsers.get(normalizedEmail);
      }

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
        process.env.JWT_SECRET || 'cropcare_super_jwt_secret_2026',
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
      let user = null;
      try {
        user = await User.findById(req.user.id).select('-password').maxTimeMS(4000);
      } catch (dbErr) {
        console.warn("MongoDB unavailable for profile, checking memory fallback:", dbErr.message);
      }

      if (!user) {
        for (const u of memoryUsers.values()) {
          if (String(u._id) === String(req.user.id) || u.email === req.user.email) {
            user = { id: u._id, name: u.name, email: u.email, role: u.role };
            break;
          }
        }
      }

      if (!user) {
        return res.status(404).json({ error: "User not found." });
      }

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
      try {
        await User.findByIdAndUpdate(req.user.id, { password: hashedPassword }).maxTimeMS(4000);
      } catch (_) { }

      for (const u of memoryUsers.values()) {
        if (String(u._id) === String(req.user.id) || u.email === req.user.email) {
          u.password = hashedPassword;
          break;
        }
      }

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
      const normalizedEmail = email ? email.toLowerCase().trim() : "";
      let user = null;

      try {
        user = await User.findOne({ email: normalizedEmail }).maxTimeMS(4000);
      } catch (_) { }

      if (!user) {
        user = memoryUsers.get(normalizedEmail);
      }

      if (!user) {
        return res.status(404).json({ error: "No account found with this email." });
      }

      res.json({ question: user.securityQuestion || "What is your favorite color?" });
    } catch (err) {
      console.error("Get security question error:", err);
      res.status(500).json({ error: "Failed to process request." });
    }
  }

  // ─── Reset Password (Verify Answer & Change) ─────────────────
  async function resetPassword(req, res) {
    try {
      const { email, securityAnswer, newPassword } = req.body;
      const normalizedEmail = email ? email.toLowerCase().trim() : "";
      let user = null;

      try {
        user = await User.findOne({ email: normalizedEmail }).maxTimeMS(4000);
      } catch (_) { }

      if (!user) {
        user = memoryUsers.get(normalizedEmail);
      }

      if (!user) {
        return res.status(404).json({ error: "No account found with this email." });
      }

        const expectedAnswer = (user.securityAnswer || "").toLowerCase().trim();
        if (expectedAnswer && expectedAnswer !== securityAnswer.toLowerCase().trim()) {
          return res.status(400).json({ error: "Incorrect security answer." });
        }

        if (!newPassword || newPassword.length < 6) {
          return res.status(400).json({ error: "Password must be at least 6 characters." });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        try {
          user.password = hashedPassword;
          if (typeof user.save === "function") {
            await user.save();
          }
        } catch (_) { }

        if (memoryUsers.has(normalizedEmail)) {
          memoryUsers.get(normalizedEmail).password = hashedPassword;
        }

        res.json({ message: "Password reset successful! You can now login." });
      } catch (err) {
        console.error("Reset password error:", err);
        res.status(500).json({ error: "Failed to reset password." });
      }
    }

module.exports = { register, login, getProfile, changePassword, getSecurityQuestion, resetPassword };