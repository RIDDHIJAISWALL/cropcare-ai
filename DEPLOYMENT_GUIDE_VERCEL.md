# 🚀 CropCare AI — Complete Vercel Deployment Guide

This guide walks you through deploying **CropCare AI** to production using **Vercel** (for Frontend & Backend) and **Render** (for the Python ML Service).

---

## 🏗️ Deployment Architecture

| Component | Technology | Deployed On | Why |
| :--- | :--- | :--- | :--- |
| **Frontend** | React.js + Vite | **Vercel** | Ultra-fast global edge CDN, native Vite support. |
| **Backend API** | Node.js + Express | **Vercel** | Deployed as a high-performance Serverless function via `backend/vercel.json`. |
| **Database** | MongoDB | **MongoDB Atlas** | Cloud database cluster. |
| **ML Microservice** | Python FastAPI + Random Forest | **Render** *(Free)* | **Important**: Vercel has a hard **50MB** serverless size limit, whereas your trained ML model (`crop_rf_model.pkl`) is **153MB**. Render supports large models on its free tier. *(Note: The backend also has automatic fallback protection so predictions still work even before deploying the ML service!)* |

---

## 📋 Prerequisites
1. A free [GitHub](https://github.com/) account.
2. A free [Vercel](https://vercel.com/) account (sign in with your GitHub).
3. Push your project to a GitHub repository:
   ```bash
   git add .
   git commit -m "Configure Vercel deployment files"
   git push origin main
   ```

---

## 🔹 STEP 1: Deploy the Node.js Backend on Vercel

1. Log into your [Vercel Dashboard](https://vercel.com/dashboard).
2. Click **"Add New..."** $\rightarrow$ **"Project"**.
3. Select your **`cropcare-ai`** GitHub repository and click **Import**.
4. In the configuration screen:
   * **Project Name**: `cropcare-ai-backend` (or your preferred name)
   * **Root Directory**: Click *Edit* and select **`backend`**
   * **Framework Preset**: Select **Other**
5. Expand the **Environment Variables** section and add:
   * `MONGO_URI`: `mongodb+srv://riddhijaiswal1406_db_user:Riddhi1406@gullyeatscluster.uhjsulm.mongodb.net/cropcare_db?appName=GullyEatsCluster`
   * `JWT_SECRET`: `cropcare_secret_production_key_2026`
   * `JWT_EXPIRES_IN`: `7d`
   * `ML_SERVICE_URL`: *(Leave blank or add your Render ML URL later)*
6. Click **Deploy**.
7. Once deployed, copy your backend URL (e.g., `https://cropcare-ai-backend.vercel.app`).
   * Verify it: Open `https://cropcare-ai-backend.vercel.app/api/health` in your browser. It should return `{"status": "ok", "message": "CropCare AI Backend is running 🌱"}`.

---

## 🔹 STEP 2: Deploy the React Frontend on Vercel

1. In your [Vercel Dashboard](https://vercel.com/dashboard), click **"Add New..."** $\rightarrow$ **"Project"**.
2. Select the **same `cropcare-ai`** repository and click **Import**.
3. In the configuration screen:
   * **Project Name**: `cropcare-ai`
   * **Root Directory**: Click *Edit* and select **`frontend`**
   * **Framework Preset**: **Vite** (auto-detected)
4. Expand the **Environment Variables** section and add:
   * `VITE_API_URL`: Your deployed backend API URL with `/api` appended:
     ```text
     https://cropcare-ai-backend.vercel.app/api
     ```
     *(Make sure to replace with your actual backend URL from Step 1!)*
5. Click **Deploy**.
6. Once deployed, open your frontend URL (e.g., `https://cropcare-ai.vercel.app`)! 🎉

---

## 🔹 STEP 3 (Optional): Deploy the Python ML Microservice on Render (Free)

To run the full 153MB Random Forest model in the cloud:

1. Sign up for a free account at [Render.com](https://render.com/).
2. Click **"New +"** $\rightarrow$ **"Web Service"**.
3. Connect your GitHub repository.
4. Configure the settings:
   * **Name**: `cropcare-ml-service`
   * **Root Directory**: `ml-service`
   * **Language / Environment**: `Python 3`
   * **Build Command**: `pip install -r requirements.txt`
   * **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   * **Instance Type**: **Free**
5. Click **Create Web Service**.
6. Once deployed, copy your Render URL (e.g., `https://cropcare-ml-service.onrender.com`).
7. Go back to your **Vercel Backend Project** $\rightarrow$ **Settings** $\rightarrow$ **Environment Variables**:
   * Set `ML_SERVICE_URL` to `https://cropcare-ml-service.onrender.com`
   * Click **Redeploy**.

---

## ✅ What Has Already Been Configured For You in the Code:

* `frontend/vercel.json`: Handles SPA client routing rewrites (`/crop-recommendation`, `/dashboard`, etc. won't return 404).
* `frontend/src/services/api.js`: Dynamically uses `import.meta.env.VITE_API_URL` in production.
* `backend/vercel.json`: Configures Serverless function mapping (`@vercel/node`).
* `backend/api/index.js`: Serverless entry point for Vercel.
* `backend/src/server.js`: Exports the Express `app` for Serverless invocation.
* `backend/src/controllers/crop.controller.js`: Includes intelligent fallback logic so predictions always work smoothly.
* `ml-service/render.yaml`: Pre-configured deployment blueprint for the ML microservice.
