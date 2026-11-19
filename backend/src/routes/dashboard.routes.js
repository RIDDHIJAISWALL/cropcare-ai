const express = require("express");
const { getDashboardHistory, deleteHistoryRecord } = require("../controllers/dashboard.controller");
const { verifyToken } = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/history", verifyToken, getDashboardHistory);
router.delete("/history/:id", verifyToken, deleteHistoryRecord);

module.exports = router;
