import React, { useEffect, useState } from "react";
import axios from "axios";
import "./profile_page.css";
import "./account_settings.css"; // ✅ include your settings CSS
import { Home } from "lucide-react";
import Navbar from "../navigation_bar/nav_bar";

export default function ProfilePage() {
  const [user, setUser] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState("overview");

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (storedUser) {
      setUser(storedUser);

      const fetchData = async () => {
        try {
          const [reportsRes, notifRes, activitiesRes] = await Promise.all([
            axios.get(`http://localhost:8081/reports/${storedUser.accounts_id}`),
            axios.get(`http://localhost:8081/notifications/${storedUser.accounts_id}`),
            axios.get(`http://localhost:8081/activities/${storedUser.accounts_id}`),
          ]);

          const combined = [
            ...(reportsRes.data.reports || []).map((r) => ({
              trans_no: `R-${r.report_id}`,
              datetime: r.created_at,
              action: "Report",
              module: r.category || "Incident",
              details: `Status: ${r.status}`,
            })),
            ...(notifRes.data.notifications || []).map((n) => ({
              trans_no: `N-${n.id}`,
              datetime: n.created_at,
              action: "Notification",
              module: n.type || "System",
              details: n.message,
            })),
            ...(activitiesRes.data.activities || []).map((a) => ({
              trans_no: `A-${a.activities_id}`,
              datetime: a.datetime,
              action: a.action,
              module: a.module,
              details: a.details,
            })),
          ];

          combined.sort((a, b) => new Date(b.datetime) - new Date(a.datetime));
          setActivities(combined);
        } catch (err) {
          console.error("Error fetching activities:", err);
        } finally {
          setLoading(false);
        }
      };

      fetchData();
    }
  }, []);

  if (!user) return <p>Loading user...</p>;

  return (
    <div className="profile-page">
      <Navbar />
      <div className="profile-container">
        {/* Sidebar */}
        <aside className="profile-sidebar">
          <div className="profile-card">

            <div className="profile-photo">
             <img src={  user.profile_image ? `http://localhost:8081${user.profile_image}`: "/no-image.png" } alt="Profile" />
            </div>
            
            <h2 className="profile-name">{user.username}</h2>
            <p className="profile-fullname">{user.fullname || "No Name Provided"}</p>

            <div className="profile-details">
              <p>
                <strong>ID:</strong> {user.accounts_id || "N/A"}
              </p>
              <span className={`role-badge ${user.role || "none"}`}>
                {user.role?.toUpperCase() || "NONE"}
              </span>
            </div>
          </div>

          <ul className="profile-menu">
            <li
              className={activeSection === "overview" ? "active" : ""}
              onClick={() => setActiveSection("overview")}
            >
              🏠 Overview
            </li>
            <li
              className={activeSection === "settings" ? "active" : ""}
              onClick={() => setActiveSection("settings")}
            >
              ⚙️ Account Settings
            </li>
            <li
              className={activeSection === "help" ? "active" : ""}
              onClick={() => setActiveSection("help")}
            >
              ❓ Help
            </li>
          </ul>
        </aside>

        {/* Main Content */}
        <main className="profile-feed">
          {activeSection === "overview" && (
            <>
              <div className="feed-header">
                <h3>Recent Activities</h3>
              </div>

              {loading ? (
                <p>Loading activities...</p>
              ) : (
                <div className="activity-table-container">
                  <table className="activity-table">
                    <thead>
                      <tr>
                        <th>Trans #</th>
                        <th>Date/Time</th>
                        <th>Activities</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activities.length > 0 ? (
                        activities.map((act, i) => (
                          <tr key={i}>
                            <td>{act.trans_no}</td>
                            <td>{new Date(act.datetime).toLocaleString()}</td>
                            <td>
                              <span className="badge login">{act.action}</span>{" "}
                              <span className="badge portal">{act.module}</span>{" "}
                              {act.details}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3}>No recent activities.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {activeSection === "settings" && <AccountSettings user={user} />}

          {activeSection === "help" && (
            <div className="help-section">
              <h3>Need Help?</h3>
              <p>If you experience any issues, contact our support team.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

//Account settings// lets goooo

function AccountSettings({ user }) {
  const [username, setUsername] = useState(user.username);
  const [password, setPassword] = useState("");
  const [profileImage, setProfileImage] = useState(null);
  const [preview, setPreview] = useState(user.profile_image || "");

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    setProfileImage(file);
    if (file) setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append("username", username);
    formData.append("password", password);
    if (profileImage) {
      formData.append("profile_image", profileImage);
    }

    try {
      const res = await axios.put(
        `http://localhost:8081/users/${user.accounts_id}`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      alert("Account updated successfully!");

      // ✅ Update local storage
      localStorage.setItem(
        "user",
        JSON.stringify({
          ...user,
          username,
          profile_image: res.data.profile_image || preview,
        })
      );

      // ✅ Update preview UI instantly
      window.location.reload();
    } catch (error) {
      console.error("Error updating account:", error);
      alert("Failed to update account.");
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

        <div className="preview">
          <img src={preview || "/no-image.png"} alt="Preview" />
        </div>

       <button type="submit" className="button-account">Save Changes</button>
      </form>
    </div>
  );
}

