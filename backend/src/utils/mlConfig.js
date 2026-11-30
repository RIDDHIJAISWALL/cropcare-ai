const AppConfig = require("../models/AppConfig");

const ML_URL_CONFIG_KEY = "ml_service_url";

function normalizeUrl(url) {
  return String(url || "").trim().replace(/\/+$/, "");
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch (_) {
    return false;
  }
}

/**
 * Resolve the active ML service URL from MongoDB first, falling back to env/localhost.
 */
async function resolveMlServiceUrl() {
  try {
    const doc = await AppConfig.findOne({ key: ML_URL_CONFIG_KEY })
      .maxTimeMS(3000)
      .lean();
    if (doc && doc.value && isValidHttpUrl(doc.value)) {
      return {
        url: normalizeUrl(doc.value),
        source: "mongodb",
        updatedAt: doc.updatedAt || null,
      };
    }
  } catch (err) {
    console.warn("Could not read ML_SERVICE_URL from MongoDB:", err.message);
  }

  const fallback = process.env.ML_SERVICE_URL || "http://127.0.0.1:8000";
  return {
    url: normalizeUrl(fallback),
    source: process.env.ML_SERVICE_URL ? "env" : "default",
    updatedAt: null,
  };
}

module.exports = {
  ML_URL_CONFIG_KEY,
  normalizeUrl,
  isValidHttpUrl,
  resolveMlServiceUrl,
};
