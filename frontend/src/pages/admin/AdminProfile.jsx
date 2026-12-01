import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Save, KeyRound, Eye, EyeOff, LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import "./Admin.css";

function AdminProfile() {
  const { admin, updateProfile, changePassword, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState(() => ({
    fullName: admin?.fullName || "",
    username: admin?.username || "",
    email: admin?.email || "",
    phone: admin?.phone || "",
  }));
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile(profileForm);
      showToast("Admin profile updated successfully.", "success");
    } catch (err) {
      showToast(err.response?.data?.error || "Could not update profile.", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword.length < 6) {
      showToast("New password must be at least 6 characters.", "error");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast("New passwords do not match.", "error");
      return;
    }

    setSavingPassword(true);
    try {
      await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      showToast("Password changed successfully.", "success");
    } catch (err) {
      showToast(err.response?.data?.error || "Could not change password.", "error");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast("Signed out successfully.", "info");
    navigate("/admin/login", { replace: true });
  };

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <h1>Admin Profile & Security</h1>
          <p>Update your administrator account information and security credentials.</p>
        </div>
        <button type="button" className="admin-danger-btn" onClick={handleLogout}>
          <LogOut size={16} />
          Logout
        </button>
      </div>

      <div className="admin-two-col">
        {/* PROFILE INFO */}
        <form className="admin-form-section" onSubmit={handleProfileSubmit}>
          <h2>Profile Information</h2>

          <div className="admin-form-group">
            <label htmlFor="prof-name">Full Name *</label>
            <input
              id="prof-name"
              type="text"
              required
              value={profileForm.fullName}
              onChange={(e) =>
                setProfileForm({ ...profileForm, fullName: e.target.value })
              }
            />
          </div>

          <div className="admin-grid-2">
            <div className="admin-form-group">
              <label htmlFor="prof-username">Username *</label>
              <input
                id="prof-username"
                type="text"
                required
                value={profileForm.username}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, username: e.target.value })
                }
              />
            </div>

            <div className="admin-form-group">
              <label htmlFor="prof-phone">Phone Number</label>
              <input
                id="prof-phone"
                type="tel"
                value={profileForm.phone}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, phone: e.target.value })
                }
              />
            </div>
          </div>

          <div className="admin-form-group">
            <label htmlFor="prof-email">Email Address *</label>
            <input
              id="prof-email"
              type="email"
              required
              value={profileForm.email}
              onChange={(e) =>
                setProfileForm({ ...profileForm, email: e.target.value })
              }
            />
          </div>

          <button
            type="submit"
            className="admin-primary-btn"
            disabled={savingProfile}
          >
            <Save size={16} />
            {savingProfile ? "Saving..." : "Update Profile"}
          </button>
        </form>

        {/* CHANGE PASSWORD */}
        <form className="admin-form-section" onSubmit={handlePasswordSubmit}>
          <h2>Change Password</h2>

          <div className="admin-form-group">
            <label htmlFor="cur-pass">Current Password *</label>
            <input
              id="cur-pass"
              type={showPasswords ? "text" : "password"}
              required
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
              }
            />
          </div>

          <div className="admin-form-group">
            <label htmlFor="new-pass">New Password (min 6 chars) *</label>
            <input
              id="new-pass"
              type={showPasswords ? "text" : "password"}
              required
              value={passwordForm.newPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, newPassword: e.target.value })
              }
            />
          </div>

          <div className="admin-form-group">
            <label htmlFor="conf-pass">Confirm New Password *</label>
            <input
              id="conf-pass"
              type={showPasswords ? "text" : "password"}
              required
              value={passwordForm.confirmPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
              }
            />
          </div>

          <div style={{ marginBottom: "16px" }}>
            <button
              type="button"
              className="admin-secondary-btn"
              onClick={() => setShowPasswords((p) => !p)}
              style={{ fontSize: "12px", padding: "7px 12px" }}
            >
              {showPasswords ? <EyeOff size={14} /> : <Eye size={14} />}
              {showPasswords ? "Hide Passwords" : "Show Passwords"}
            </button>
          </div>

          <button
            type="submit"
            className="admin-primary-btn"
            disabled={savingPassword}
          >
            <KeyRound size={16} />
            {savingPassword ? "Updating Password..." : "Change Password"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AdminProfile;
