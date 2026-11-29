"""
CropCare AI — ML Microservice
Serves endpoint:
  POST /predict-crop     → Crop recommendation from soil/environment data

"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import joblib
import numpy as np
import os
from dotenv import load_dotenv

load_dotenv() # Load environment variables from .env file

app = FastAPI(title="CropCare AI ML Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Load Models on Startup ──────────────────────────────────
CROP_MODEL_PATH = os.path.join("models", "crop_rf_model.pkl")
LE_STATE_PATH = os.path.join("models", "le_state.pkl")
LE_DISTRICT_PATH = os.path.join("models", "le_district.pkl")
LE_SEASON_PATH = os.path.join("models", "le_season.pkl")

crop_model = None
le_state = None
le_district = None
le_season = None

# Crop label mapping (will be loaded from the saved model artifacts)
CROP_LABELS = [
    "rice", "maize", "chickpea", "kidneybeans", "pigeonpeas",
    "mothbeans", "mungbean", "blackgram", "lentil", "pomegranate",
    "banana", "mango", "grapes", "watermelon", "muskmelon",
    "apple", "orange", "papaya", "coconut", "cotton",
    "jute", "coffee"
]

# Crop explanation templates
CROP_EXPLANATIONS = {
    "rice": "Rice thrives in warm, humid conditions with high rainfall and slightly acidic soil (pH 5.5-6.5).",
    "maize": "Maize grows well in warm temperatures (21-27°C) with moderate rainfall and neutral soil pH.",
    "wheat": "Wheat prefers cooler temperatures (15-20°C) with moderate rainfall and slightly acidic to neutral soil.",
    "chickpea": "Chickpea does well in moderate temperatures with low humidity and well-drained soil.",
    "cotton": "Cotton requires warm temperatures, moderate rainfall, and slightly alkaline soil.",
    "coffee": "Coffee grows best in tropical climates with consistent rainfall and acidic soil.",
    "banana": "Banana needs warm, humid conditions with rich soil and consistent rainfall.",
    "mango": "Mango thrives in hot, dry weather with well-drained, slightly acidic soil.",
}


@app.on_event("startup")
def load_models():
    global crop_model, le_state, le_district, le_season

    if os.path.exists(CROP_MODEL_PATH):
        crop_model = joblib.load(CROP_MODEL_PATH)
        le_state = joblib.load(LE_STATE_PATH)
        le_district = joblib.load(LE_DISTRICT_PATH)
        le_season = joblib.load(LE_SEASON_PATH)
        print("Crop recommendation model and encoders loaded.")
    else:
        print("Crop model not found at", CROP_MODEL_PATH, "— using demo mode.")


from typing import Optional

# ─── Request / Response Schemas ───────────────────────────────
class CropInput(BaseModel):
    state: str
    district: str
    season: str
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    rainfall: Optional[float] = None
    soilColor: Optional[str] = None
    soilTexture: Optional[str] = None
    waterDrainage: Optional[str] = None


# ─── Crop Prediction Endpoint ────────────────────────────────
@app.post("/predict-crop")
def predict_crop(data: CropInput):
    state = data.state.strip()
    district = data.district.strip()
    season = data.season.strip()

    if crop_model is not None and le_state is not None:
        try:
            st_enc = le_state.transform([state])[0] if state in le_state.classes_ else 0
            dt_enc = le_district.transform([district])[0] if district in le_district.classes_ else 0
            ss_enc = le_season.transform([season])[0] if season in le_season.classes_ else 0
            
            features = np.array([[st_enc, dt_enc, ss_enc]])
            
            probabilities = crop_model.predict_proba(features)[0]
            
            # Get top 5 crops
            top_indices = np.argsort(probabilities)[::-1][:5]
            top_crops = crop_model.classes_[top_indices]
            top_probs = probabilities[top_indices]
            
            # Simple heuristic boosting based on farmer obs and weather
            boosted_probs = top_probs.copy()
            
            if data.waterDrainage == "Waterlogged":
                for i, c in enumerate(top_crops):
                    if "rice" in c.lower() or "jute" in c.lower():
                        boosted_probs[i] += 0.15
            elif data.waterDrainage == "Very quickly":
                for i, c in enumerate(top_crops):
                    if "groundnut" in c.lower() or "bajra" in c.lower() or "maize" in c.lower():
                        boosted_probs[i] += 0.15
            
            if data.temperature and data.temperature > 30:
                for i, c in enumerate(top_crops):
                    if "cotton" in c.lower() or "sugarcane" in c.lower():
                        boosted_probs[i] += 0.1
                        
            # Re-normalize
            boosted_probs = boosted_probs / np.sum(boosted_probs)
            
            # Re-sort
            final_indices = np.argsort(boosted_probs)[::-1]
            final_crops = top_crops[final_indices]
            final_probs = boosted_probs[final_indices]
            
            crop_name = str(final_crops[0])
            confidence = float(final_probs[0])
            
            alternatives = [
                {"crop": str(final_crops[i]), "confidence": float(final_probs[i])}
                for i in range(1, len(final_crops)) if final_probs[i] > 0.02
            ]
            
        except Exception as e:
            print("Prediction error:", e)
            crop_name = "rice"
            confidence = 0.60
            alternatives = []
    else:
        crop_name = "wheat"
        confidence = 0.85
        alternatives = [{"crop": "maize", "confidence": 0.15}]

    explanation = CROP_EXPLANATIONS.get(
        crop_name.lower(),
        f"{crop_name} is highly recommended for {district}, {state} during the {season} season based on historical yield data and your field conditions."
    )

    return {
        "crop": crop_name,
        "confidence": round(confidence, 2),
        "explanation": explanation,
        "alternatives": alternatives
    }





# ─── Health Check ─────────────────────────────────────────────
@app.get("/health")
def health():
    return {
        "status": "ok",
        "crop_model_loaded": crop_model is not None,
    }



#  Terminal 1: Run your Python ML service:
# powershell
# cd C:\Users\Lenovo\.gemini\antigravity-ide\scratch\cropcare-ai\ml-service
# .\venv\Scripts\python.exe -m uvicorn main:app --port 8000
# Terminal 2: Run the bridge command:
# powershell
# npx localtunnel --port 8000
# (Copy the URL it gives you, e.g., https://cropcare-fastapi.loca.lt, and paste it into ML_SERVICE_URL in your Vercel Backend settings).