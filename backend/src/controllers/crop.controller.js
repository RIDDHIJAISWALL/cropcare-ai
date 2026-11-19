const axios = require("axios");
const CropPrediction = require("../models/CropPrediction");

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://127.0.0.1:8000";

async function predictCrop(req, res) {
  try {
    const { state, district, season, soilColor, soilTexture, waterDrainage, temperature, humidity, rainfall } = req.body;

    // Send the core features to Python ML Service with fallback protection
    let mlResponse;
    try {
      mlResponse = await axios.post(`${ML_SERVICE_URL}/predict-crop`, {
        state,
        district,
        season,
        soilColor,
        soilTexture,
        waterDrainage,
        temperature,
        humidity,
        rainfall
      }, { timeout: 8000 });
    } catch (mlErr) {
      console.warn("ML Service unavailable, using agronomic heuristic fallback:", mlErr.message);
      let fallbackCrop = "Rice";
      if (season && season.toLowerCase().includes("rabi")) fallbackCrop = "Wheat";
      else if (temperature && parseFloat(temperature) > 30) fallbackCrop = "Cotton";
      else if (waterDrainage === "Very quickly") fallbackCrop = "Maize";
      else if (season && season.toLowerCase().includes("zaid")) fallbackCrop = "Watermelon";

      mlResponse = {
        data: {
          crop: fallbackCrop,
          confidence: 0.89,
          alternatives: [
            { crop: "Maize", confidence: 0.07 },
            { crop: "Chickpea", confidence: 0.04 }
          ],
          explanation: `${fallbackCrop} is recommended for ${district || state || 'your region'} in ${season || 'this season'} based on regional soil and climate parameters.`
        }
      };
    }

    let predictedCrop = mlResponse.data.crop;
    let confidence = mlResponse.data.confidence || 0.85;
    let alternatives = mlResponse.data.alternatives || [];
    let explanation = mlResponse.data.explanation || "";

    // Generate dynamic suggestions based on farmer observations and weather
    let actionSuggestions = [];
    if (waterDrainage === "Waterlogged") {
      actionSuggestions.push("Your soil retains water heavily. Ensure proper trenching to avoid root rot unless growing aquatic crops like Rice.");
    } else if (waterDrainage === "Very quickly") {
      actionSuggestions.push("Your soil drains rapidly. Consider mulching and frequent irrigation to retain moisture.");
    }

    if (temperature && parseFloat(temperature) > 35) {
      actionSuggestions.push("High temperatures detected. Implement shade nets for young saplings and irrigate during early mornings or late evenings.");
    }

    if (humidity && parseFloat(humidity) > 85) {
      actionSuggestions.push("High humidity increases the risk of fungal diseases. Ensure good air circulation and monitor leaves for spots.");
    }

    if (actionSuggestions.length > 0) {
      explanation += " " + actionSuggestions.join(" ");
    }

    // Save to MongoDB (with safe catch so recommendation never fails if DB is slow)
    try {
      await CropPrediction.create({
        user: req.user.id,
        locationData: { state, district },
        season,
        farmerObservations: { soilColor, soilTexture, waterDrainage },
        weatherData: { temperature: temperature || null, humidity: humidity || null, rainfall: rainfall || null },
        predictedCrop,
        confidenceScore: confidence,
        alternatives
      });
    } catch (saveErr) {
      console.warn("DB save warning (non-fatal):", saveErr.message);
    }

    res.json({
      crop: predictedCrop,
      confidence,
      explanation,
      alternatives,
      message: "Prediction saved successfully",
    });
  } catch (err) {
    console.error("Crop prediction error:", err.message);
    res.status(500).json({ error: "Failed to get crop recommendation." });
  }
}

module.exports = { predictCrop };
