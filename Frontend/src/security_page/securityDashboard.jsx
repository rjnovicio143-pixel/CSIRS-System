import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AccountSettings from "./security_account";
import "./security.css";

function SecurityDashboard() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [view, setView] = useState("all");
  const [search, setSearch] = useState("");

  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user")) || {};

  // Redirect if not security
  useEffect(() => {
    if (!user || (user.role !== "security_officer" && user.role !== "security")) {
      navigate("/");
    }
  }, [navigate, user]);

  // Fetch reports
  const fetchReports = async () => {
    try {
      const res = await fetch("http://localhost:8081/security/reports");
      const data = await res.json();
      if (data.status === "success") {
        setReports(data.reports);
      }
    } catch (err) {
      console.error("Fetch reports error:", err);
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh
  useEffect(() => {
    fetchReports();
    const interval = setInterval(fetchReports, 1000);
    return () => clearInterval(interval);
  }, []);

  // Handle report actions
  const handleAction = async (reportId, action, accounts_id) => {
    const confirmMessage =
      action === "Accepted"
        ? `Accept report #${reportId} and forward to Admin?`
        : `Set report #${reportId} as ${action}?`;
    if (!window.confirm(confirmMessage)) return;
    setUpdating(reportId);

    try {
      const res = await fetch(`http://localhost:8081/security/reports/${reportId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: action, accounts_id }),
      });
      const data = await res.json();
      if (data.status === "success") {
        alert(`✅ Report updated to: ${action}`);
        fetchReports();
      } else {
        alert("⚠️ Failed to update report status");
      }
    } catch (err) {
      console.error("Update error:", err);
      alert("⚠️ Server error while updating");
    } finally {
      setUpdating(null);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/");
  };

  // Filtered reports per view
const displayedReports = reports
  .filter(r => {
    // Filter by current view
    if (view === "accepted" && r.status !== "Accepted") return false;
    if (view === "ongoing" && r.status !== "Ongoing") return false;
    if (view === "solved" && r.status !== "Solved") return false;
    if (view === "rejected" && r.status !== "Rejected") return false;
    return true;
  })
  .filter(r => {
    // Filter by search input
    const term = search.toLowerCase();
    return (
      r.category.toLowerCase().includes(term) ||
      r.location.toLowerCase().includes(term) ||
      r.description.toLowerCase().includes(term) ||
      r.username?.toLowerCase().includes(term) ||
      r.fullname?.toLowerCase().includes(term)
    );
  });

  // Status badge class
  const getStatusClass = status => status.toLowerCase().replace(/\s+/g, "-");

  // --- NEW badge logic per status ---
  const lastSeen = {
    all: parseInt(localStorage.getItem("lastSeen_all") || "0"),
    accepted: parseInt(localStorage.getItem("lastSeen_accepted") || "0"),
    ongoing: parseInt(localStorage.getItem("lastSeen_ongoing") || "0"),
    solved: parseInt(localStorage.getItem("lastSeen_solved") || "0"),
    rejected: parseInt(localStorage.getItem("lastSeen_rejected") || "0"),
  };

  const newAllReports = reports.some(r => r.report_id > lastSeen.all);
  const newAcceptedReports = reports.some(r => r.status === "Accepted" && r.report_id > lastSeen.accepted);
  const newOngoingReports = reports.some(r => r.status === "Ongoing" && r.report_id > lastSeen.ongoing);
  const newSolvedReports = reports.some(r => r.status === "Solved" && r.report_id > lastSeen.solved);
  const newRejectedReports = reports.some(r => r.status === "Rejected" && r.report_id > lastSeen.rejected);

  const markAsSeen = (viewName) => {
    const maxId = reports.length > 0 ? reports[0].report_id : 0;
    localStorage.setItem(`lastSeen_${viewName}`, maxId);
  };

  return (
    <div className="security-dashboard">
      <aside className="security-sidebar">
        <div className="sidebar-profile">
          <img
            src={user.profile_image ? `http://localhost:8081${user.profile_image}` : "/default-avatar.png"}
            alt="Profile"
            className="profile-avatar"
          />
          <div className="profile-info">
            <h4>{user.fullname || "Security Officer"}</h4>
            <p>{user.role || "Security"}</p>
          </div>
        </div>

        <div className="sidebar-section">
          <h5>MANAGE</h5>
          <ul>
            <li className={view === "all" ? "active" : ""} onClick={() => { setView("all"); markAsSeen("all"); }}>
              📋 All Reports {newAllReports && <span className="new-badge">NEW</span>}
            </li>
            <li className={view === "accepted" ? "active" : ""} onClick={() => { setView("accepted"); markAsSeen("accepted"); }}>
              ✅ Accepted {newAcceptedReports && <span className="new-badge">NEW</span>}
            </li>
            <li className={view === "ongoing" ? "active" : ""} onClick={() => { setView("ongoing"); markAsSeen("ongoing"); }}>
              ⏳ Ongoing {newOngoingReports && <span className="new-badge">NEW</span>}
            </li>
            <li className={view === "solved" ? "active" : ""} onClick={() => { setView("solved"); markAsSeen("solved"); }}>
              ✅ Solved {newSolvedReports && <span className="new-badge">NEW</span>}
            </li>
            <li className={view === "rejected" ? "active" : ""} onClick={() => { setView("rejected"); markAsSeen("rejected"); }}>
              ❌ Rejected {newRejectedReports && <span className="new-badge">NEW</span>}
            </li>
          </ul>
        </div>

        <div className="sidebar-section">
          <h5>SETTINGS</h5>
          <ul>
            <li className={view === "settings" ? "active" : ""} onClick={() => setView("settings")}>⚙️ Account Settings</li>
            <li onClick={handleLogout} className="logout-link">🚪 Logout</li>
          </ul>
        </div>
      </aside>

      <main className="security-main">
        <header className="main-header">
          <h1>
            {view === "accepted" ? "Accepted Reports" :
             view === "ongoing" ? "Ongoing Reports" :
             view === "solved" ? "Solved Reports" :
             view === "rejected" ? "Rejected Reports" :
             view === "settings" ? "Account Settings" :
             "All Incident Reports"}
          </h1>
          {view !== "settings" && (
            <input
              type="text"
              className="search-bar"
              placeholder="Search reports..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          )}
        </header>

        <div className="security-content">
          {view === "settings" ? (
            <AccountSettings user={user} />
          ) : loading ? (
            <p>Loading reports...</p>
          ) : displayedReports.length > 0 ? (
            <div className={["accepted","ongoing","solved"].includes(view) ? "accepted-reports" : "table-container"}>
              {["accepted","ongoing","solved"].includes(view) ? (
                displayedReports.map(r => (
                  <div className="report-card" key={r.report_id}>
                    {r.evidence_file ? (
                      <img src={`http://localhost:8081/uploads/${r.evidence_file}`} alt="Evidence" className="report-image" />
                    ) : (
                      <div className="no-image">No Image</div>
                    )}
                    <div className="report-details">
                      <h3 style={{
                        color: r.category === "Critical Emergency" || r.status === "Immediate Response Needed" ? "red" : "inherit",
                        fontWeight: r.category === "Critical Emergency" || r.status === "Immediate Response Needed" ? "bold" : "normal",
                      }}>{r.category}</h3>
                      <p><strong>Description:</strong> {r.description}</p>
                      <p><strong>Location:</strong> {r.location}</p>
                      <p><strong>Reporter:</strong> {r.anonymous === 1 ? "Anonymous" : `${r.fullname} (${r.username})`}</p>
                      <p><strong>Status:</strong> <span className={`status ${getStatusClass(r.status)}`}>{r.status}</span></p>
                      <p><strong>Date:</strong> {new Date(r.created_at).toLocaleString()}</p>
                      <div className="action-buttons">
                        {(r.status === "Accepted" || r.status === "Ongoing") && (
                          <>
                            {r.status === "Accepted" && (
                              <>
                                <button onClick={() => handleAction(r.report_id, "Ongoing", r.accounts_id)} disabled={updating === r.report_id} className="ongoing-btn">Ongoing</button>
                                <button onClick={() => handleAction(r.report_id, "Solved", r.accounts_id)} disabled={updating === r.report_id} className="solved-btn">Solved</button>
                                <button onClick={() => handleAction(r.report_id, "Rejected", r.accounts_id)} disabled={updating === r.report_id} className="reject-btn">Reject</button>
                              </>
                            )}
                            {r.status === "Ongoing" && (
                              <button onClick={() => handleAction(r.report_id, "Solved", r.accounts_id)} disabled={updating === r.report_id} className="solved-btn">Mark as Solved</button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <table className="security-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Reporter</th>
                      <th>Category</th>
                      <th>Location</th>
                      <th>Status</th>
                      <th>Action</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedReports.map(r => (
                      <tr key={r.report_id}>
                        <td>{r.report_id}</td>
                        <td>{r.anonymous === 1 ? "Anonymous" : r.username}</td>
                        <td>{r.category}</td>
                        <td>{r.location}</td>
                        <td><span className={`status ${getStatusClass(r.status)}`}>{r.status}</span></td>
                        <td>
                          {(r.status === "Pending" || r.status === "Immediate Response Needed") && (
                            <div className="action-buttons">
                              <button onClick={() => handleAction(r.report_id, "Accepted", r.accounts_id)} disabled={updating === r.report_id} className="accept-btn">Accept</button>
                              {r.status !== "Immediate Response Needed" && (
                                <button onClick={() => handleAction(r.report_id, "Rejected", r.accounts_id)} disabled={updating === r.report_id} className="reject-btn">Reject</button>
                              )}
                            </div>
                          )}
                          {(r.status === "Accepted" || r.status === "Ongoing" || r.status === "Solved" || r.status === "Rejected") && <span>—</span>}
                        </td>
                        <td>{new Date(r.created_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ) : (
            <p>No reports found.</p>
          )}
        </div>
      </main>
    </div>
  );
}

export default SecurityDashboard;
