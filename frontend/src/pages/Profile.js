import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { updateProfile, changePassword, clearAuthMessages } from "../store/authSlice";
import { showToast } from "../store/toastSlice";
import { PageHeader, Field, Badge } from "../components/ui";

export default function Profile() {
  const dispatch = useDispatch();
  const { user, message, error } = useSelector((s) => s.auth);
  const [profile, setProfile] = useState({ name: "", phone: "", jobTitle: "" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });

  useEffect(() => {
    if (user) setProfile({ name: user.name || "", phone: user.phone || "", jobTitle: user.jobTitle || "" });
  }, [user]);

  useEffect(() => {
    if (message) {
      dispatch(showToast(message));
      dispatch(clearAuthMessages());
      setPw({ currentPassword: "", newPassword: "" });
    }
    if (error) {
      dispatch(showToast(error, "error"));
      dispatch(clearAuthMessages());
    }
  }, [message, error, dispatch]);

  const saveProfile = async (e) => {
    e.preventDefault();
    await dispatch(updateProfile(profile));
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 6) {
      dispatch(showToast("New password must be at least 6 characters", "error"));
      return;
    }
    await dispatch(changePassword(pw));
  };

  return (
    <>
      <PageHeader title="My Profile" subtitle="Manage your account settings" />

      <div className="dash-grid" style={{ maxWidth: 900 }}>
        <div className="card">
          <h3 className="card-title">Profile</h3>
          <p className="cell-muted" style={{ marginBottom: 12 }}>
            {user?.email} · <Badge value={user?.role} />
          </p>
          <form onSubmit={saveProfile}>
            <Field label="Name *"><input required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></Field>
            <Field label="Phone"><input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Field>
            <Field label="Job Title"><input value={profile.jobTitle} onChange={(e) => setProfile({ ...profile, jobTitle: e.target.value })} /></Field>
            <button className="btn">Save Profile</button>
          </form>
        </div>

        <div className="card">
          <h3 className="card-title">Change Password</h3>
          <form onSubmit={savePassword}>
            <Field label="Current Password *">
              <input type="password" required value={pw.currentPassword}
                onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
            </Field>
            <Field label="New Password *">
              <input type="password" required minLength={6} value={pw.newPassword}
                onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
            </Field>
            <button className="btn">Update Password</button>
          </form>
        </div>
      </div>
    </>
  );
}
