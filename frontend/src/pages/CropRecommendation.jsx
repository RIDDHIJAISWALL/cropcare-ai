import { useState } from "react";
import { FlaskConical, Sprout, RotateCcw, MapPin, CloudRain, ShieldCheck } from "lucide-react";
import API from "../services/api";
import toast from "react-hot-toast";
import locationsData from "../data/locations.json";
import "./CropRecommendation.css";

const SEASONS = ["Kharif", "Rabi", "Summer", "Whole Year", "Winter", "Autumn"];

const initialForm = {
  state: "Andaman and Nicobar Islands",
  district: "NICOBARS",
  season: "Kharif",
  soilColor: "Dark/black",
  soilTexture: "Smooth and sticky",
  waterDrainage: "Moderately",
  temperature: "",
  humidity: "",
  rainfall: "",
};

export default function CropRecommendation() {
  const [form, setForm] = useState(initialForm);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const availableDistricts = locationsData[form.state] || [];

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "state") {
      setForm({ ...form, state: value, district: locationsData[value][0] });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const fetchWeather = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    
    const loadingToast = toast.loading("Getting your location and weather...");
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          
          const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation`);
          const data = await res.json();
          
          if (data && data.current) {
            const estRainfall = data.current.precipitation > 0 ? (data.current.precipitation * 30 + 50) : 120;
            
            setForm((prev) => ({
              ...prev,
              temperature: data.current.temperature_2m.toString(),
              humidity: data.current.relative_humidity_2m.toString(),
              rainfall: estRainfall.toString()
            }));
            toast.success("Live weather data auto-filled!", { id: loadingToast });
          }
        } catch (error) {
          toast.error("Failed to fetch weather data", { id: loadingToast });
        }
      },
      (error) => {
        toast.error("Could not get your location.", { id: loadingToast });
      }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      // Clean up empty string fields for FastAPI
      const payload = { ...form };
      if (!payload.temperature) delete payload.temperature;
      if (!payload.humidity) delete payload.humidity;
      if (!payload.rainfall) delete payload.rainfall;

      const res = await API.post("/crop", payload);
      setResult(res.data);
      toast.success("Crop prediction complete!");
    } catch (err) {
      toast.error(err.response?.data?.error || "Prediction failed");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm(initialForm);
    setResult(null);
  };

  return (
    <div className="crop-page page-wrapper">
      <div className="container">
        <div className="page-header fade-in">
          <h1 className="section-title">
            <FlaskConical size={32} style={{ display: "inline", verticalAlign: "middle" }} /> CropCare Soil Intelligence
          </h1>
          <p className="section-subtitle">
            Provide your location, real-time weather, and field observations. Our AI will give you the most accurate crop recommendations.
          </p>
        </div>

        <div className="crop-layout">
          {/* ─── Form ─── */}
          <form onSubmit={handleSubmit} className="glass-card crop-form slide-up">
            <h2 className="form-title">Step 1: Location & Season</h2>
            
            <div className="form-grid">
              <div className="form-group">
                <label className="input-label">State</label>
                <select name="state" className="input-field" value={form.state} onChange={handleChange} required>
                  {Object.keys(locationsData).map(state => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="input-label">District</label>
                <select name="district" className="input-field" value={form.district} onChange={handleChange} required>
                  {availableDistricts.map(dist => (
                    <option key={dist} value={dist}>{dist}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="input-label">Growing Season</label>
                <select name="season" className="input-field" value={form.season} onChange={handleChange} required>
                  {SEASONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', borderBottom: '1px solid var(--color-border)', paddingBottom: '14px', marginBottom: '20px' }}>
              <h2 className="form-title" style={{ borderBottom: 'none', margin: 0, padding: 0 }}>Step 2: Live Weather</h2>
              <button type="button" className="btn btn-secondary" onClick={fetchWeather} style={{ fontSize: '0.85rem', padding: '6px 12px' }}>
                <MapPin size={16} /> Auto-fill Weather
              </button>
            </div>
            
            <div className="form-grid">
              <div className="form-group">
                <label className="input-label">Temperature (°C)</label>
                <input type="number" name="temperature" className="input-field" placeholder="e.g. 25" value={form.temperature} onChange={handleChange} step="any" />
              </div>
              <div className="form-group">
                <label className="input-label">Humidity (%)</label>
                <input type="number" name="humidity" className="input-field" placeholder="e.g. 80" value={form.humidity} onChange={handleChange} step="any" />
              </div>
              <div className="form-group">
                <label className="input-label">Est. Rainfall (mm)</label>
                <input type="number" name="rainfall" className="input-field" placeholder="e.g. 200" value={form.rainfall} onChange={handleChange} step="any" />
              </div>
            </div>

            <h2 className="form-title" style={{ marginTop: '20px' }}>Step 3: Field Observations</h2>
            
            <div className="form-grid">
              <div className="form-group">
                <label className="input-label">What does your soil look like?</label>
                <select name="soilColor" className="input-field" value={form.soilColor} onChange={handleChange} required>
                  <option value="Dark/black">Dark / Black</option>
                  <option value="Brown">Brown</option>
                  <option value="Light/brown">Light / Brown</option>
                  <option value="Reddish">Reddish</option>
                </select>
              </div>

              <div className="form-group">
                <label className="input-label">How does the soil feel (wet)?</label>
                <select name="soilTexture" className="input-field" value={form.soilTexture} onChange={handleChange} required>
                  <option value="Very sticky">Very sticky (Clay-like)</option>
                  <option value="Smooth and sticky">Smooth and sticky</option>
                  <option value="Loose and gritty">Loose and gritty (Sandy)</option>
                  <option value="Soft and crumbly">Soft and crumbly (Loamy)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="input-label">Water drainage after rain?</label>
                <select name="waterDrainage" className="input-field" value={form.waterDrainage} onChange={handleChange} required>
                  <option value="Very quickly">Disappears very quickly</option>
                  <option value="Moderately">Drains moderately</option>
                  <option value="Slowly">Takes a few hours / Slowly</option>
                  <option value="Waterlogged">Remains wet for a day+</option>
                </select>
              </div>
            </div>

            <div className="form-actions" style={{ marginTop: '30px' }}>
              <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }}>
                {loading ? (
                  <><span className="spinner" style={{ width: 20, height: 20 }}></span> Analyzing Soil & Weather...</>
                ) : (
                  <><Sprout size={20} /> Predict Best Crop</>
                )}
              </button>
            </div>
          </form>

          {/* ─── Result ─── */}
          {result && (
            <div className="result-container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="glass-card result-card fade-in">
                <div className="result-emoji">🏆</div>
                <h2 className="result-crop">{result.crop.charAt(0).toUpperCase() + result.crop.slice(1)}</h2>
                <p className="result-label">Top Recommended Crop</p>

                <div className="result-confidence">
                  <div className="confidence-header">
                    <span>Confidence Score</span>
                    <span className="confidence-value">{Math.round(result.confidence * 100)}%</span>
                  </div>
                  <div className="confidence-bar">
                    <div className="confidence-fill" style={{ width: `${result.confidence * 100}%` }}></div>
                  </div>
                </div>
                
                {result.explanation && (
                  <div className="result-explanation" style={{ marginTop: '20px', padding: '15px', backgroundColor: 'rgba(255, 255, 255, 0.4)', borderRadius: '10px' }}>
                    <ShieldCheck size={20} style={{ color: 'var(--color-primary)', marginBottom: '10px' }} />
                    <p style={{ margin: 0, fontSize: '0.95rem' }}>{result.explanation}</p>
                  </div>
                )}
              </div>

              {result.alternatives && result.alternatives.length > 0 && (
                <div className="glass-card fade-in" style={{ padding: '20px', animationDelay: '0.2s' }}>
                  <h3 style={{ margin: '0 0 15px 0', fontSize: '1.2rem', color: 'var(--color-primary-dark)' }}>Alternative Crops</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {result.alternatives.map((alt, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', backgroundColor: 'rgba(255, 255, 255, 0.5)', borderRadius: '8px' }}>
                        <span style={{ fontWeight: 600, fontSize: '1.1rem', textTransform: 'capitalize' }}>{alt.crop}</span>
                        <span style={{ color: 'var(--color-text-dim)', fontSize: '0.9rem' }}>{Math.round(alt.confidence * 100)}% Match</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
