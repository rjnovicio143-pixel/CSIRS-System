import React, { useState } from "react";
import axios from "axios";
import "./account_settings.css";

export default function AccountSettings({ user }) {
  const [username, setUsername] = useState(user.username);
  const [password, setPassword] = useState("");
  const [profileImage, setProfileImage] = useState(user.profile_image || "");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Prepare payload
      const payload = { username };
      if (password.trim()) payload.password = password; // Only send if new password
      payload.profile_image = profileImage;

      // Send update request
      await axios.put(`http://localhost:8081/users/${user.accounts_id}`, payload);

      // Update local storage
      localStorage.setItem(
        "user",
        JSON.stringify({ ...user, username, profile_image: profileImage })
      );

      alert("Account updated successfully!");
      setPassword(""); // Clear password field
    } catch (error) {
      console.error("Error updating account:", error);
      alert("Failed to update account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="settings-section">
      <h3>Manage Account</h3>
      <form onSubmit={handleSubmit} className="account-form">
        <label>Username</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />

        <label>New Password</label>
        <input
          type="password"
          placeholder="Leave blank to keep current password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <label>Profile Image URL</label>
        <input
          type="text"
          value={profileImage}
          onChange={(e) => setProfileImage(e.target.value)}
        />

        <div className="preview">
          <img
            src={profileImage || "/no-image.png"}
            alt="Preview"
            onError={(e) => (e.target.src = "/no-image.png")} // fallback if URL is invalid
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </div>
  );
}
