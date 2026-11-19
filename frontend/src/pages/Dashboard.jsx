import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { LayoutDashboard, FlaskConical, Leaf, Clock } from "lucide-react";
import API from "../services/api";
import toast from "react-hot-toast";
import "./Dashboard.css";

export default function Dashboard() {
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get("/dashboard/history")
      .then((res) => setHistory(res.data.history))
      .catch(() => toast.error("Failed to load dashboard history"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="page-wrapper" style={{ display: "flex", justifyContent: "center", paddingTop: 80 }}>
        <div className="spinner"></div>
      </div>
    );
  }

  const cropCount = history.length;
  const uniqueCrops = new Set(history.map(h => h.result)).size;

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    try {
      await API.delete(`/dashboard/history/${id}`);
      setHistory(history.filter(h => h.id !== id));
      toast.success("Record deleted");
    } catch (err) {
      toast.error("Failed to delete record");
    }
  };

  return (
    <div className="dashboard-page page-wrapper">
      <div className="container">
        <div className="dash-header fade-in">
          <h1 className="section-title">
            <LayoutDashboard size={32} style={{ display: "inline", verticalAlign: "middle" }} /> Dashboard
          </h1>
          <p className="section-subtitle">Welcome back, {user?.name} 👋</p>
        </div>

        {/* ─── Stats ─── */}
        <div className="grid-3 dash-stats slide-up">
          <div className="glass-card stat-card">
            <Clock size={28} style={{ color: "var(--color-accent)", marginBottom: 8 }} />
            <div className="stat-value">{cropCount}</div>
            <div className="stat-label">Total Predictions</div>
          </div>

          <div className="glass-card stat-card">
            <FlaskConical size={28} style={{ color: "var(--color-primary-light)", marginBottom: 8 }} />
            <div className="stat-value">{uniqueCrops}</div>
            <div className="stat-label">Unique Crops Recommended</div>
          </div>
        </div>

        {/* ─── Unified History ─── */}
        <div className="glass-card dash-section fade-in" style={{ animationDelay: "0.2s" }}>
          <h2 className="dash-section-title">
            <Clock size={20} /> Your Prediction History
          </h2>
          {history.length === 0 ? (
            <p className="empty-text">No predictions yet. Try predicting a crop!</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Input Details</th>
                    <th>Result</th>
                    <th>Confidence</th>
                    <th>Date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span style={{ color: 'var(--color-primary-light)', fontWeight: 'bold' }}><FlaskConical size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }}/> Crop</span>
                      </td>
                      <td style={{ fontSize: '0.9rem', color: 'var(--color-text-dim)' }}>
                        {item.details}
                      </td>
                      <td style={{ fontWeight: 600, textTransform: "capitalize" }}>
                        {item.result}
                      </td>
                      <td>
                        <span className="badge badge-success">{Math.round(item.confidenceScore * 100) || 95}%</span>
                      </td>
                      <td style={{ color: "var(--color-text-dim)" }}>
                        {new Date(item.createdAt).toLocaleString()}
                      </td>
                      <td>
                        <button onClick={() => handleDelete(item.id)} className="btn btn-secondary btn-sm" style={{ padding: "4px 8px", fontSize: "0.8rem", color: "red", borderColor: "red", backgroundColor: "transparent" }}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
