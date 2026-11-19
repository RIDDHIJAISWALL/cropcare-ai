# CropCare AI - Comprehensive Project Walkthrough & Architecture Plan

## 1. Introduction & Project Vision
**CropCare AI** is a comprehensive agricultural assistant designed to help farmers make data-driven decisions. The platform leverages Machine Learning (ML) to provide personalized crop recommendations based on soil metrics and environmental conditions. 

This document serves as the complete walkthrough of what has been built and the exact architecture plan we are following for the backend and database.

---

## 2. Technology Stack
Our platform utilizes a modernized MERN stack combined with a dedicated Python microservice.
- **Frontend**: React.js, Vite, React Router, custom CSS, `lucide-react` for icons.
- **Backend**: Node.js, Express.js.
- **Database**: **MongoDB** (using Mongoose ORM) for flexible, document-based storage.
- **Machine Learning Service**: Python, FastAPI, scikit-learn (Random Forest) for crop prediction.
- **Security & Auth**: JSON Web Tokens (JWT) & bcryptjs for encrypted passwords.

---

## 3. Features & Role-Based Access Control
The platform handles two distinct types of users to ensure proper data isolation and management.

### A. Authentication System
- **Smart Login Portal**: The login page features a clear option/toggle allowing the user to **"Login as Farmer"** or **"Login as Admin"**.
- **Security**: Passwords are mathematically hashed using bcrypt. Successful logins grant a secure JWT token.

### B. The Single Admin Role
- **Registration**: There is only one Admin account (created manually or via a secret server-side key).
- **Dashboard Features**:
  - The Admin has a dedicated panel to view a comprehensive list of all registered farmers (including names, emails, and join dates).
  - The Admin has the privilege to **delete users** (e.g., in case of spam or malicious activity).
  - The Admin can view total platform statistics.

### C. The Farmer Role
- **Registration**: Farmers can easily sign up and log in to the platform.
- **Dashboard Features**:
  - Farmers have a personalized dashboard where they can see their **previous predictions**.
  - Every prediction is saved and displayed with a **proper date and timestamp**.
  - **Crop Confidence Scores**: For crop predictions, the dashboard prominently displays the ML model's confidence score (e.g., 92% match) for transparency.
  - Strict data isolation: Farmers can only see their own data; they have no access to other farmers' records or the admin panel.

---

## 4. Core ML Capabilities & Optimized Workflows

### Crop Recommendation Engine
- **Input (Smart Weather Integration)**: The farmer enters soil metrics (Nitrogen, Phosphorus, Potassium, pH). Instead of manually entering weather, the system uses **GPS/Location to fetch real-time weather data** (Temperature, Humidity, Rainfall) via an external Weather API.
- **Processing**: The Node.js backend forwards this combined data to the Python ML Service, running a Random Forest model.
- **Output**: Predicts the best crop to grow, returns a **Confidence Score**, and saves the result to the farmer's history in MongoDB.

---

## 5. System Flowchart
This flowchart shows the complete process, including authentication, role separation (Admin vs Farmer), smart weather fetching, and ML crop prediction.

![System Flowchart](./flowchart.png)

---

## 6. High-Level Design (HLD) Architecture
This High-Level Design (HLD) diagram visualizes the complete macro-architecture of the system. It illustrates how the Frontend (React), Node.js API Gateway, MongoDB, ML Microservice, and external Weather API are physically connected.

![High-Level Design](./hld.png)

---

## 7. Comprehensive API Routes Plan

### Auth Routes
- `POST /api/auth/register` - Create a new farmer account
- `POST /api/auth/login` - Authenticate, check role (Admin/Farmer), and receive JWT token

### Admin Routes (Protected)
- `GET /api/admin/users` - Fetch all registered farmers
- `DELETE /api/admin/users/:id` - Delete a specific farmer account

### Farmer Routes (Protected)
- `GET /api/user/history` - Fetch farmer's past predictions (sorted by date/timestamp)
- `POST /api/predict/crop` - Submit soil data -> Analyze -> Save to DB -> Return recommended crop
