const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const verifyToken = (req, res, next) => {
  const token = req.header("Authorization")?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Access denied. No token provided." });

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
    req.user = verified;
    next();
  } catch (err) {
    res.status(400).json({ error: "Invalid token." });
  }
};

const verifyAdmin = (req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user && req.user.role === 'Admin') {
      next();
    } else {
      res.status(403).json({ error: "Access denied. Admins only." });
    }
  });
};

const verifyMlSync = (req, res, next) => {
  const configuredSecret = process.env.ML_SYNC_SECRET;
  const providedSecret = req.header("x-ml-sync-key");

  if (configuredSecret && providedSecret) {
    const a = Buffer.from(configuredSecret);
    const b = Buffer.from(providedSecret);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      req.syncActor = "ml-sync-key";
      return next();
    }
    return res.status(403).json({ error: "Invalid ML sync key." });
  }

  return verifyAdmin(req, res, next);
};

module.exports = { verifyToken, verifyAdmin, verifyMlSync };
