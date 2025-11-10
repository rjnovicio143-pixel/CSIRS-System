// 📄 AccountSettings.jsx
import React, { useState } from "react";
import axios from "axios";
import AdminHeader from "./adminHeader";


// ⚙️ Account Settings Component
function AccountSettings({ user }) {
  // 🧠 States for user input
  const [username, setUsername] = useState(user.username);
  const [password, setPassword] = useState("");
  const [profileImage, setProfileImage] = useState(null);
  const [preview, setPreview] = useState(user.profile_image || "");

  // 📸 Handle profile image upload
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    setProfileImage(file);
    if (file) setPreview(URL.createObjectURL(file));
  };

  // 💾 Handle update submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append("username", username);
    formData.append("password", password);
    if (profileImage) formData.append("profile_image", profileImage);

    try {
      const res = await axios.put(
        `http://localhost:8081/users/${user.accounts_id}`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      alert("✅ Account updated successfully!");

      // 🧱 Update localStorage
      localStorage.setItem(
        "user",
        JSON.stringify({
          ...user,
          username,
          profile_image: res.data.profile_image || preview,
        })
      );

      // 🔄 Refresh instantly
      window.location.reload();
    } catch (error) {
      console.error("Error updating account:", error);
      alert("⚠️ Failed to update account.");
    }
  };

  return (

    <div className="settings-section">
        <AdminHeader/>
      <h3>Manage Account</h3>

      {/* 📝 Account Update Form */}
      <form onSubmit={handleSubmit} className="account-form">
        <label>Username</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />

        <label>New Password</label>
        <input
          type="password"
          placeholder="Leave blank to keep current password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <label>Profile Image</label>
        <input type="file" accept="image/*" onChange={handleImageChange} />

        {/* 🖼️ Profile Preview */}
        <div className="preview">
          <img src={preview || "/no-image.png"} alt="Preview" />
        </div>

        <button type="submit" className="button-account">Save Changes</button>
      </form>
    </div>
  );
}

export default AccountSettings;
