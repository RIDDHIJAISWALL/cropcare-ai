import axios from "axios";

// Automatically detect whether we are running locally or in production on Vercel
const isBrowser = typeof window !== "undefined";
const isLocal = isBrowser && (
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
);

const defaultBaseURL = isLocal
  ? "http://localhost:5000/api"
  : "https://cropcare-ai-fawn.vercel.app/api";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || defaultBaseURL,
});

// Attach JWT token to every request if available
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("cropcare_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default API;
