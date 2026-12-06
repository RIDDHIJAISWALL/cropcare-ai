# 🌱 CropCare AI — Smart Agricultural Recommendation & Advisory System

**CropCare AI** is a full-stack, microservices-powered agricultural decision-support web application designed to help Indian farmers choose the most suitable crops for their land without needing expensive soil lab tests.

By combining **historical Indian crop production data**, **real-time GPS weather updates** (via Open-Meteo), and **simple field observations** (soil color, texture, and water drainage), CropCare AI delivers instant, data-backed crop recommendations, confidence scores, top alternative crops, and practical agronomic advice.

---

## 🌐 Live Deployments

- **Frontend (Web App):** https://cropcare-ai-wrgq.vercel.app
- **Backend (API Gateway):** https://cropcare-ai-fawn.vercel.app

---

## ✨ Key Features

- **Zero-Lab-Test Crop Recommendation:** Farmers only enter State, District, Season (`Kharif`, `Rabi`, `Zaid`) and simple visual soil observations (Soil Color, Soil Texture, Water Drainage) instead of complex N-P-K laboratory values.
- **Automatic Live Weather Integration:** Uses browser Geolocation and the **Open-Meteo API** to fetch real-time temperature, relative humidity, and rainfall automatically.
- **Random Forest ML Engine:** Evaluates regional patterns with `predict_proba()` to return the primary recommended crop, confidence percentage, and top alternative crops, enhanced with real-time weather/drainage boosting.
- **Dynamic Agronomic Advice:** Generates actionable warnings and crop care tips tailored to weather and field drainage conditions.
- **Fault-Tolerant Architecture (Graceful Degradation):** If the Python FastAPI ML microservice is offline or unreachable, the Node.js backend seamlessly falls back to embedded Random Forest knowledge vectors (`crop_ml_knowledge.json`) and agronomic rules so users never face downtime.
- **Secure Auth & Role-Based Access Control (RBAC):** JWT authentication, Bcrypt password hashing (10 salt rounds), security-question password recovery, personal farmer prediction history dashboards, and an Admin management panel.

---

## 🏗️ System Architecture

```text
┌─────────────────────────────┐
│   Frontend (React + Vite)   │  ──► Open-Meteo API (Live Weather via GPS)
│   Hosted on Vercel CDN      │
└──────────────┬──────────────┘
               │ HTTPS + JWT (Axios)
               ▼
┌─────────────────────────────┐
│  Backend API Gateway        │  ──► MongoDB Atlas (Users, AppConfig,
│  Node.js + Express (Vercel) │      & CropPrediction History)
└──────────────┬──────────────┘
               │ HTTP POST (/predict-crop)
               ▼
┌─────────────────────────────┐
│  ML Microservice            │
│  Python + FastAPI + Uvicorn │
│  Scikit-Learn Random Forest │
└─────────────────────────────┘
```

---

## 🛠️ Technology Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | React 19, Vite, React Router DOM, Axios, Lucide React, React Hot Toast, Vanilla CSS |
| **Backend** | Node.js, Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv` |
| **Database** | MongoDB Atlas (Cloud), `mongodb-memory-server` (local development fallback) |
| **ML Service** | Python, FastAPI, Uvicorn, Scikit-Learn (`RandomForestClassifier`), Pandas, NumPy, Joblib |
| **External APIs & Hosting** | Open-Meteo Weather API, Vercel Serverless, GitHub |

---

## 📁 Project Structure

```text
cropcare-ai/
├── backend/
│   ├── api/
│   │   └── index.js                  # Vercel serverless entry point
│   ├── scripts/
│   │   └── start-ml-tunnel.js        # Localtunnel auto-sync helper for ML microservice
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                 # MongoDB Atlas & local fallback connection
│   │   ├── controllers/              # Auth, Crop, Dashboard, and Admin controllers
│   │   ├── data/
│   │   │   └── crop_ml_knowledge.json# Embedded fallback crop knowledge vectors
│   │   ├── middleware/
│   │   │   └── auth.middleware.js    # JWT, Admin RBAC, and ML-sync verification
│   │   ├── models/                   # User, CropPrediction, and AppConfig schemas
│   │   ├── routes/                   # Express REST API routes
│   │   ├── utils/
│   │   │   └── mlConfig.js           # Dynamic ML URL resolution helpers
│   │   └── server.js                 # Express app setup & default admin seeding
│   ├── package.json
│   └── vercel.json
│
├── frontend/
│   ├── public/                       # Static assets & icons
│   ├── src/
│   │   ├── components/               # Header, Footer
│   │   ├── context/
│   │   │   └── AuthContext.jsx       # Client authentication state
│   │   ├── data/
│   │   │   └── locations.json        # Indian States & Districts dataset
│   │   ├── pages/                    # Home, Login, Register, CropRecommendation, Dashboard, Profile, Admin
│   │   ├── services/
│   │   │   └── api.js                # Axios client with JWT interceptor & environment auto-detection
│   │   └── App.jsx                   # Routing & protected/admin route guards
│   ├── package.json
│   └── vercel.json
│
└── ml-service/
    ├── data/
    │   └── crop_production.csv       # Historical Indian crop production dataset
    ├── models/
    │   ├── crop_rf_model.pkl         # Compressed Random Forest classifier
    │   ├── le_state.pkl              # State LabelEncoder
    │   ├── le_district.pkl           # District LabelEncoder
    │   └── le_season.pkl             # Season LabelEncoder
    ├── scripts/
    │   └── train_crop_model.py       # Model training & joblib serialization script
    ├── main.py                       # FastAPI service (/predict-crop, /health)
    └── requirements.txt
```

---

## ⚙️ Local Setup & Installation

### Prerequisites
- **Node.js** (v18+ recommended)
- **Python** (v3.10+ recommended)
- **MongoDB Atlas** URI (optional locally — falls back to in-memory MongoDB if omitted)

### 1. Clone the Repository
```bash
git clone https://github.com/RIDDHIJAISWALL/cropcare-ai.git
cd cropcare-ai
```

### 2. Start the Python ML Microservice
```bash
cd ml-service
python -m venv venv

# On Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# On macOS/Linux:
# source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
*(Optional)* To retrain the Random Forest model from `data/crop_production.csv`:
```bash
python scripts/train_crop_model.py
```

### 3. Start the Backend API Server
Create a `.env` file inside `backend/` (never commit `.env` to Git):
```env
MONGO_URI="<your-mongodb-atlas-connection-string>"
JWT_SECRET="<your-strong-jwt-secret>"
JWT_EXPIRES_IN="7d"
ML_SERVICE_URL="http://localhost:8000"
PORT=5000
```
Then install dependencies and start the server:
```bash
cd ../backend
npm install
npm run dev
```

### 4. Start the Frontend Client
```bash
cd ../frontend
npm install
npm run dev
```
Open the local URL printed by Vite (usually `http://localhost:5173`).

---

## 🔌 Core API Endpoints

### Auth (`/api/auth`)
- `POST /api/auth/register` — Register a new Farmer or Admin account
- `POST /api/auth/login` — Authenticate user and issue JWT token
- `GET /api/auth/profile` — Fetch authenticated user profile *(Protected)*
- `PUT /api/auth/change-password` — Update account password *(Protected)*
- `POST /api/auth/get-security-question` — Retrieve recovery security question
- `POST /api/auth/reset-password` — Reset password using security answer

### Crop Recommendation (`/api/crop`)
- `POST /api/crop` — Generate crop recommendation (calls FastAPI `/predict-crop` with automatic fallback) and save to history *(Protected)*

### Dashboard (`/api/dashboard`)
- `GET /api/dashboard/history` — Fetch logged-in user's prediction history *(Protected)*
- `DELETE /api/dashboard/history/:id` — Delete a saved prediction record *(Protected)*

### Admin (`/api/admin`)
- `GET /api/admin/users` — List all registered farmers *(Admin only)*
- `DELETE /api/admin/users/:id` — Remove a farmer account *(Admin only)*
- `GET /api/admin/ml-url` / `PUT /api/admin/ml-url` — Read or dynamically update the active ML microservice URL *(Admin / Sync Key)*

### ML Microservice (`ml-service`)
- `POST /predict-crop` — Returns primary crop, confidence score, explanation, and top alternatives
- `GET /health` — Service health and model load status

---

## 🌍 Sustainable Development Goals (SDGs) Alignment

- **SDG 2 — Zero Hunger:** Supports food security through informed, data-driven crop selection.
- **SDG 12 — Responsible Consumption and Production:** Promotes efficient use of agricultural resources, water, and inputs.
- **SDG 13 — Climate Action:** Incorporates real-time weather updates for climate-aware crop planning.
- **SDG 15 — Life on Land:** Encourages sustainable land-use practices suited to local soil conditions.
