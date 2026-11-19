const express = require("express");
const { register, login, getProfile, changePassword } = require("../controllers/auth.controller");
const { verifyToken } = require("../middleware/auth.middleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/profile", verifyToken, getProfile);
router.put("/change-password", verifyToken, changePassword);
router.post("/get-security-question", require("../controllers/auth.controller").getSecurityQuestion);
router.post("/reset-password", require("../controllers/auth.controller").resetPassword);

module.exports = router;
