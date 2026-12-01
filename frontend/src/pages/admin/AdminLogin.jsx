import { useState } from "react";
import { Navigate, Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, ArrowRight, ArrowLeft, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import "./Admin.css";

function AdminLogin() {
  const { isAuthenticated, loading, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!loading && isAuthenticated) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(identifier.trim(), password, remember);
      showToast("Welcome back to Trinetra Realty Admin Console.", "success");
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        "Unable to sign in. Please verify your credentials and ensure the API server is running.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-brand">
          <div className="admin-login-logo-box">
               <img src="/logo.png" alt="Trinetra Realty Logo" />
          </div>
          <span className="admin-login-badge">
            <ShieldCheck size={14} />
            Protected Admin Portal
          </span>
          <h1>Trinetra Realty</h1>
          <p>Sign in to manage properties, galleries, and customer enquiries.</p>
        </div>

        {error && <div className="admin-alert-error">{error}</div>}

        <form className="admin-login-form" onSubmit={handleSubmit}>
          <div className="admin-field">
            <label htmlFor="admin-identifier">EMAIL OR USERNAME *</label>
            <div className="admin-input-wrap">
              <Mail size={17} />
              <input
                id="admin-identifier"
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter admin email or username"
              />
            </div>
          </div>

          <div className="admin-field">
            <label htmlFor="admin-password">PASSWORD *</label>
            <div className="admin-input-wrap">
              <Lock size={17} />
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div className="admin-login-options">
            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span>Keep me signed in</span>
            </label>
          </div>

          <button
            type="submit"
            className="admin-primary-btn full-width"
            disabled={submitting}
          >
            {submitting ? "Signing in..." : "Sign In to Dashboard"}
            <ArrowRight size={17} />
          </button>
        </form>

        <div className="admin-login-footer">
          <Link to="/" className="admin-back-link">
            <ArrowLeft size={15} />
            Back to Trinetra Realty Website
          </Link>
        </div>
      </div>
    </div>
  );
}

export default AdminLogin;
