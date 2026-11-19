const CropPrediction = require("../models/CropPrediction");

async function getDashboardHistory(req, res) {
  try {
    const userId = req.user.id;

    // Fetch crop predictions
    const crops = await CropPrediction.find({ user: userId }).sort({ createdAt: -1 }).lean();

    // Map to frontend history format
    const history = crops.map(c => {
      // Build details string based on new schema
      let details = "";
      if (c.locationData && c.locationData.district) {
        details += `${c.locationData.district}, ${c.locationData.state}`;
      } else {
        details += "Unknown Location";
      }
      
      if (c.season) {
        details += ` | ${c.season}`;
      }

      return {
        id: c._id,
        type: "crop",
        result: c.predictedCrop,
        confidenceScore: c.confidenceScore,
        details: details,
        createdAt: c.createdAt
      };
    });

    res.json({ history });
  } catch (err) {
    console.error("Dashboard history error:", err);
    res.status(500).json({ error: "Failed to fetch dashboard history." });
  }
}

async function deleteHistoryRecord(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await CropPrediction.findOneAndDelete({ _id: id, user: userId });
    
    if (!result) {
      return res.status(404).json({ error: "Record not found or unauthorized" });
    }

    res.json({ message: "Record deleted successfully" });
  } catch (err) {
    console.error("Delete history error:", err);
    res.status(500).json({ error: "Failed to delete record." });
  }
}

module.exports = { getDashboardHistory, deleteHistoryRecord };
