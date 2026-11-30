const User = require("../models/User");
const CropPrediction = require("../models/CropPrediction");
const AppConfig = require("../models/AppConfig");
const {
  ML_URL_CONFIG_KEY,
  normalizeUrl,
  isValidHttpUrl,
  resolveMlServiceUrl,
} = require("../utils/mlConfig");

// ─── Get All Farmers ─────────────────────────────────────────
async function getAllFarmers(req, res) {
  try {
    const farmers = await User.find({ role: 'Farmer' }).select('-password');
    res.json({ users: farmers });
  } catch (err) {
    console.error("Fetch farmers error:", err);
    res.status(500).json({ error: "Failed to fetch farmers." });
  }
}

// ─── Delete Farmer ───────────────────────────────────────────
async function deleteFarmer(req, res) {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ error: "User not found." });

    // Delete their history
    await CropPrediction.deleteMany({ user: id });
    await User.findByIdAndDelete(id);

    res.json({ message: "Farmer and all related data deleted successfully." });
  } catch (err) {
    console.error("Delete farmer error:", err);
    res.status(500).json({ error: "Failed to delete farmer." });
  }
}

// ─── Get Active ML Service URL ───────────────────────────────
async function getMlServiceUrl(req, res) {
  try {
    const config = await resolveMlServiceUrl();
    res.json(config);
  } catch (err) {
    console.error("Get ML URL error:", err);
    res.status(500).json({ error: "Failed to fetch ML service URL." });
  }
}

// ─── Update Active ML Service URL ────────────────────────────
async function updateMlServiceUrl(req, res) {
  try {
    const normalized = normalizeUrl(req.body?.url);
    if (!normalized || !isValidHttpUrl(normalized)) {
      return res.status(400).json({ error: "A valid http:// or https:// URL is required." });
    }

    const updatedBy = req.user?.email || req.syncActor || "admin";
    const doc = await AppConfig.findOneAndUpdate(
      { key: ML_URL_CONFIG_KEY },
      { value: normalized, updatedBy },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    console.log(`🔄 ML_SERVICE_URL updated to ${doc.value} (by ${updatedBy})`);
    res.json({
      message: "ML service URL updated successfully.",
      url: doc.value,
      updatedAt: doc.updatedAt,
    });
  } catch (err) {
    console.error("Update ML URL error:", err);
    res.status(500).json({ error: "Failed to update ML service URL." });
  }
}

module.exports = {
  getAllFarmers,
  deleteFarmer,
  getMlServiceUrl,
  updateMlServiceUrl,
};
