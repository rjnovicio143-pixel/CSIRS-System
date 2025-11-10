import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import Navbar from "../navigation_bar/nav_bar";
import "./report_inbox.css";

export default function ReportInbox() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("All");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const user = JSON.parse(localStorage.getItem("user"));

  useEffect(() => {
    if (!user) return;
    fetchReports();
  }, [user]);

  const fetchReports = async () => {
    try {
      const res = await axios.get(`http://localhost:8081/reports/${user.accounts_id}`);
      if (res.data.status === "success") {
        setReports(res.data.reports);
      }
    } catch (err) {
      console.error("Error fetching reports:", err);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Cancel report (update to "Cancelled")
  const handleCancel = async (report_id) => {
    if (!window.confirm("Are you sure you want to cancel this report?")) return;
    try {
      await axios.put(`http://localhost:8081/reports/${report_id}`, {
        status: "Cancelled",
      });
      alert("Report has been cancelled.");
      fetchReports(); // reload list
    } catch (err) {
      console.error("Error cancelling report:", err);
      alert("Failed to cancel report.");
    }
  };

  // ✅ Delete report (remove from DB)
  const handleDelete = async (report_id) => {
    if (!window.confirm("Are you sure you want to delete this report?")) return;
    try {
      await axios.delete(`http://localhost:8081/reports/${report_id}`);
      alert("Report deleted successfully!");
      fetchReports(); // reload list
    } catch (err) {
      console.error("Error deleting report:", err);
      alert("Failed to delete report.");
    }
  };

  // ✅ Filter by view (All, Accepted, Ongoing, Rejected)
  const filteredReports = useMemo(() => {
    if (view === "All") return reports;
    return reports.filter((r) => r.status.toLowerCase() === view.toLowerCase());
  }, [view, reports]);

  return (
    <div className={`report-dashboard ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>
      <Navbar />

      <div className="dashboard-body">
        {/* Sidebar */}
        <aside className={`sidebar ${sidebarOpen ? "open" : "closed"}`}>
          <button className="toggle-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? "❮" : "❯"}
          </button>

          <h2 className="sidebar-title">📁 Reports</h2>
          <ul className="sidebar-menu">
            <li className={view === "All" ? "active" : ""} onClick={() => setView("All")}>
              📨 My Reports
            </li>
            <li className={view === "Accepted" ? "active" : ""} onClick={() => setView("Accepted")}>
              ✅ Accepted
            </li>
            <li className={view === "Ongoing" ? "active" : ""} onClick={() => setView("Ongoing")}>
              🔄 Ongoing
            </li>
            <li className={view === "Rejected" ? "active" : ""} onClick={() => setView("Rejected")}>
              ❌ Rejected
            </li>
            <li className={view === "Cancelled" ? "active" : ""} onClick={() => setView("Cancelled")}>
              🚫 Cancelled
            </li>
          </ul>
        </aside>

        {/* Main content */}
        <main className="main-content">
          <h2>{view} Reports</h2>

          {loading ? (
            <p>Loading...</p>
          ) : filteredReports.length > 0 ? (
            <table className="report-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Last Updated</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((r) => (
                  <tr key={r.report_id}>
                    <td>{r.report_id}</td>
                    <td>{r.category}</td>
                    <td>{r.location}</td>
                    <td>{r.description}</td>
                    <td className={`status ${r.status.toLowerCase()}`}>{r.status}</td>
                    <td>{new Date(r.updated_at).toLocaleString()}</td>
                    <td>
                      {r.status.toLowerCase() === "pending" && (
                        <button
                          className="cancel-btn"
                          onClick={() => handleCancel(r.report_id)}
                        >
                          Cancel
                        </button>
                      )}
                      {(r.status.toLowerCase() === "rejected" ||
                        r.status.toLowerCase() === "cancelled") && (
                        <button
                          className="delete-btn"
                          onClick={() => handleDelete(r.report_id)}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No reports found for {view}.</p>
          )}
        </main>
      </div>
    </div>
  );
}
