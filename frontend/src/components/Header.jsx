import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Sprout, LayoutDashboard, FlaskConical, LogOut, User, Menu, X } from "lucide-react";
import { useState } from "react";
import "./Header.css";

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
    setMenuOpen(false);
  };

  return (
    <header className="header">
      <div className="container header-inner">
        {/* Logo */}
        <Link to="/" className="header-logo" onClick={() => setMenuOpen(false)}>
          <Sprout size={28} />
          <span>CropCare AI</span>
        </Link>

        {/* Mobile menu toggle */}
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        {/* Navigation */}
        <nav className={`header-nav ${menuOpen ? "open" : ""}`}>
          {user ? (
            <>
              {user.role === "Admin" ? (
                <>
                  <Link to="/admin" className="nav-link" onClick={() => setMenuOpen(false)}>
                    <User size={18} />
                    Admin Panel
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/crop-recommendation" className="nav-link" onClick={() => setMenuOpen(false)}>
                    <FlaskConical size={18} />
                    Crop Predict
                  </Link>
                  <Link to="/dashboard" className="nav-link" onClick={() => setMenuOpen(false)}>
                    <LayoutDashboard size={18} />
                    Dashboard
                  </Link>
                </>
              )}
              <div className="nav-user">
                <Link to="/profile" className="nav-user-name" onClick={() => setMenuOpen(false)} style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <User size={16} />
                  {user.name}
                </Link>
                <button className="btn btn-sm btn-secondary" onClick={handleLogout}>
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="nav-auth">
              <Link to="/login" className="btn btn-sm btn-secondary" onClick={() => setMenuOpen(false)}>
                Login
              </Link>
              <Link to="/register" className="btn btn-sm btn-primary" onClick={() => setMenuOpen(false)}>
                Sign Up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
