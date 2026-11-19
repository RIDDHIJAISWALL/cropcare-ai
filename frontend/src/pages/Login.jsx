import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LogIn, Mail, Lock } from "lucide-react";
import toast from "react-hot-toast";
import API from "../services/api";
import "./Auth.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Farmer");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  // Reset Password State
  const [isResetting, setIsResetting] = useState(false);
  const [questionFetched, setQuestionFetched] = useState(false);
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await login(email, password, role);
      toast.success("Welcome back! 🌱");
      if (data.user && data.user.role === "Admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleFetchQuestion = async (e) => {
    e.preventDefault();
    if (!email) return toast.error("Please enter your email first.");
    setLoading(true);
    try {
      const res = await API.post("/auth/get-security-question", { email });
      setSecurityQuestion(res.data.question);
      setQuestionFetched(true);
    } catch (err) {
      toast.error(err.response?.data?.error || "Account not found");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await API.post("/auth/reset-password", { email, securityAnswer, newPassword });
      toast.success(res.data.message);
      setIsResetting(false);
      setQuestionFetched(false);
      setSecurityAnswer("");
      setNewPassword("");
      setPassword("");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  if (isResetting) {
    return (
      <div className="auth-page page-wrapper">
        <div className="container">
          <div className="auth-card glass-card fade-in">
            <div className="auth-header">
              <Lock size={32} className="auth-icon" />
              <h1>Reset Password</h1>
              <p>{questionFetched ? "Answer your security question" : "Enter your email to find your account"}</p>
            </div>

            {!questionFetched ? (
              <form onSubmit={handleFetchQuestion} className="auth-form">
                <div className="form-group">
                  <label className="input-label">Email Address</label>
                  <div className="input-with-icon">
                    <Mail size={18} className="input-icon" />
                    <input type="email" className="input-field" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary btn-lg auth-btn" disabled={loading}>
                  {loading ? <span className="spinner" style={{ width: 20, height: 20 }}></span> : "Find Account"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="auth-form">
                <div className="form-group">
                  <label className="input-label">Security Question</label>
                  <div style={{ padding: '14px 16px', background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: '12px', fontSize: '0.95rem', fontWeight: 500, color: 'var(--color-text)' }}>
                    {securityQuestion}
                  </div>
                </div>
                <div className="form-group">
                  <label className="input-label">Your Answer</label>
                  <div className="input-with-icon">
                    <Lock size={18} className="input-icon" style={{ opacity: 0.5 }} />
                    <input 
                      type="text" 
                      className="input-field" 
                      placeholder="Enter your secret answer" 
                      value={securityAnswer} 
                      onChange={(e) => setSecurityAnswer(e.target.value)} 
                      required 
                      autoComplete="off"
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="input-label">New Password</label>
                  <div className="input-with-icon">
                    <Lock size={18} className="input-icon" />
                    <input 
                      type="password" 
                      className="input-field" 
                      placeholder="••••••••" 
                      value={newPassword} 
                      onChange={(e) => setNewPassword(e.target.value)} 
                      required 
                      autoComplete="new-password"
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary btn-lg auth-btn" disabled={loading}>
                  {loading ? <span className="spinner" style={{ width: 20, height: 20 }}></span> : "Confirm Reset"}
                </button>
              </form>
            )}

            <p className="auth-switch">
              <button onClick={() => { setIsResetting(false); setQuestionFetched(false); }} style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>
                Back to Login
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page page-wrapper">
      <div className="container">
        <div className="auth-card glass-card fade-in">
          <div className="auth-header">
            <LogIn size={32} className="auth-icon" />
            <h1>Welcome Back</h1>
            <p>Sign in to your CropCare AI account</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label className="input-label">Email</label>
              <div className="input-with-icon">
                <Mail size={18} className="input-icon" />
                <input
                  type="email"
                  className="input-field"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="input-label" style={{ marginBottom: 0 }}>Password</label>
                <button type="button" onClick={() => setIsResetting(true)} style={{ background: 'none', border: 'none', color: 'var(--color-primary-dark)', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500 }}>
                  Forgot Password?
                </button>
              </div>
              <div className="input-with-icon" style={{ marginTop: '8px' }}>
                <Lock size={18} className="input-icon" />
                <input
                  type="password"
                  className="input-field"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="input-label">Login As</label>
              <select className="input-field" value={role} onChange={(e) => setRole(e.target.value)} style={{ paddingLeft: '1rem' }}>
                <option value="Farmer">Farmer</option>
                <option value="Admin">Admin</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary btn-lg auth-btn" disabled={loading}>
              {loading ? <span className="spinner" style={{ width: 20, height: 20 }}></span> : "Sign In"}
            </button>
          </form>

          <p className="auth-switch">
            Don't have an account? <Link to="/register">Sign Up</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
