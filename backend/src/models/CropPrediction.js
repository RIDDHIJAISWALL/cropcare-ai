const mongoose = require('mongoose');

const cropPredictionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  locationData: {
    state: String,
    district: String,
  },
  season: {
    type: String,
  },
  farmerObservations: {
    soilColor: String,
    soilTexture: String,
    waterDrainage: String
  },
  weatherData: {
    temperature: Number,
    humidity: Number,
    rainfall: Number
  },
  predictedCrop: {
    type: String,
    required: true
  },
  confidenceScore: {
    type: Number
  },
  alternatives: [{
    crop: String,
    confidence: Number
  }]
}, {
  timestamps: true
});

module.exports = mongoose.model('CropPrediction', cropPredictionSchema);
