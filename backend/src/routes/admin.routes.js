const express = require("express");
const {
  getAllFarmers,
  deleteFarmer,
  getMlServiceUrl,
  updateMlServiceUrl,
} = require("../controllers/admin.controller");
const { verifyAdmin, verifyMlSync } = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/users", verifyAdmin, getAllFarmers);
router.delete("/users/:id", verifyAdmin, deleteFarmer);
router.get("/ml-url", verifyMlSync, getMlServiceUrl);
router.put("/ml-url", verifyMlSync, updateMlServiceUrl);

module.exports = router;
