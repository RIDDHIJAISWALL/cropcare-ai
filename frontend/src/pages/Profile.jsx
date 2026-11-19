import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { UserCircle, KeyRound, Save, ShieldCheck, Mail } from "lucide-react";
import API from "../services/api";
import toast from "react-hot-toast";
import "./Profile.css"; // Import the gorgeous styles!

export default function Profile() {
  const { user } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      return toast.error("Passwords do not match!");
    }
    if (password.length < 6) {
      return toast.error("Password must be at least 6 characters.");
    }

    setLoading(true);
    try {
      await API.put("/auth/change-password", { newPassword: password });
      toast.success("Password updated successfully!");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="profile-container fade-in">
        
        <div className="glass-card profile-card slide-up">
          
          {/* Avatar floating at the top */}
          <div className="profile-avatar-wrapper">
            <UserCircle size={80} style={{ color: "var(--color-primary)" }} strokeWidth={1.5} />
          </div>

          <div className="profile-header">
            <h1 className="profile-name">{user?.name}</h1>
            <span className={user?.role === "Admin" ? "badge badge-primary profile-role-badge" : "badge badge-success profile-role-badge"}>
              {user?.role}
            </span>
          </div>

          <div className="profile-section">
            <h3 className="profile-section-title">
              <ShieldCheck size={20} style={{ color: "var(--color-primary)" }} /> Account Details
            </h3>
            
            <div className="profile-detail-row">
              <span className="profile-detail-label">Email Address</span>
              <span className="profile-detail-value" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Mail size={16} /> {user?.email}
              </span>
            </div>
            
            <div className="profile-detail-row">
              <span className="profile-detail-label">Privilege Level</span>
              <span className="profile-detail-value">{user?.role} Access</span>
            </div>
          </div>

          <form onSubmit={handlePasswordChange} className="profile-section" style={{ marginBottom: 0 }}>
            <h3 className="profile-section-title">
              <KeyRound size={20} style={{ color: "var(--color-warning)" }} /> Update Password
            </h3>
            
            <div className="form-group profile-form-group">
              <label className="input-label">New Password</label>
              <input 
                type="password" 
                className="input-field" 
                placeholder="Enter new password (min. 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group profile-form-group" style={{ marginBottom: 0 }}>
              <label className="input-label">Confirm New Password</label>
              <input 
                type="password" 
                className="input-field" 
                placeholder="Re-type your new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary profile-submit-btn" disabled={loading}>
              {loading ? <span className="spinner" style={{ width: 20, height: 20 }}></span> : <Save size={20} />}
              Save New Password
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
