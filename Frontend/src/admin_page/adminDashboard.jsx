import React, { useEffect, useState } from "react";
import AdminHeader from "./adminHeader";
import "./admin.css";

function AdminDashboard() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    accepted: 0,
    ongoing: 0,
    resolved: 0,
  });
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch("http://localhost:8081/admin/reports");
      const data = await res.json();

      console.log("📦 Raw API data:", data);

      if (data?.status === "success" && Array.isArray(data.reports)) {
        // ✅ Include accepted reports only
        const acceptedReports = data.reports.filter(
          (r) =>
            r.status === "Accepted" ||
            r.status === "Ongoing" ||
            r.status === "In Progress" ||
            r.status === "Resolved"
        );

        const safeReports = acceptedReports.map((r) => ({
          ...r,
          report_id: r.report_id || r.id || "N/A",
          username: r.username || "Anonymous",
          category: r.category || "N/A",
          location: r.location || "N/A",
          description: r.description || "N/A",
          status: typeof r.status === "string" ? r.status : "Accepted",
          created_at: r.created_at || null,
        }));

        console.log("✅ Filtered Accepted Reports:", safeReports);

        setReports(safeReports);
        calculateStats(safeReports);
      } else {
        console.error("⚠️ Invalid backend response:", data);
        setReports([]);
        calculateStats([]);
        setError(
          data?.error?.sqlMessage ||
            data?.error ||
            "Failed to fetch reports."
        );
      }
    } catch (err) {
      console.error("❌ Fetch error:", err);
      setError("Error fetching reports. Is the backend running?");
      setReports([]);
      calculateStats([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (reports) => {
    const total = reports.length;
    const accepted = reports.filter((r) => r.status === "Accepted").length;
    const ongoing = reports.filter(
      (r) => r.status === "Ongoing" || r.status === "In Progress"
    ).length;
    const resolved = reports.filter((r) => r.status === "Resolved").length;

    setStats({ total, accepted, ongoing, resolved });
  };

  const handleStatusChange = async (reportId, newStatus, accounts_id) => {
    if (!reportId) return;

    try {
      const res = await fetch(`http://localhost:8081/admin/report/${reportId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, accounts_id }),
      });

      const data = await res.json();
      if (data?.status === "success") {
        alert("✅ Report status updated!");
        fetchReports(); // refresh stats automatically
      } else {
        alert(`⚠️ Failed to update status: ${data?.error || "Unknown error"}`);
      }
    } catch (err) {
      console.error("❌ Update error:", err);
      alert("Network or server error while updating status.");
    }
  };

  if (loading) return <p>Loading reports...</p>;
  if (error) return <p style={{ color: "red" }}>⚠️ {String(error)}</p>;

  return (
    <>
      <AdminHeader />
      <div className="admin-dashboard">
        <h1>Admin Dashboard</h1>
        <p>View and manage reports accepted by the Security Officer.</p>

        {/* ✅ Updated Summary Section */}
        <div className="reports-summary">
          <div className="summary-cards total">Total Reports: {stats.total}</div>
          <div className="summary-cards accepted">Accepted: {stats.accepted}</div>
          <div className="summary-cards ongoing">Ongoing: {stats.ongoing}</div>
          <div className="summary-cards resolved">Resolved: {stats.resolved}</div>
          <button className="refresh-btn" onClick={fetchReports}>
            🔄 Refresh
          </button>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Report ID</th>
              <th>User</th>
              <th>Category</th>
              <th>Location</th>
              <th>Description</th>
              <th>Status</th>
              <th>Created At</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {reports.length === 0 ? (
              <tr>
                <td colSpan="8">No accepted reports found.</td>
              </tr>
            ) : (
              reports.map((r, idx) => (
                <tr key={r.report_id || idx}>
                  <td>{r.report_id}</td>
                  <td>{r.username}</td>
                  <td>{r.category}</td>
                  <td>{r.location}</td>
                  <td>{r.description}</td>
                  <td
                    className={`status ${(r.status || "Accepted")
                      .toLowerCase()
                      .replace(/\s+/g, "-")}`}
                  >
                    {r.status || "Accepted"}
                  </td>
                  <td>
                    {r.created_at
                      ? new Date(r.created_at).toLocaleString()
                      : "N/A"}
                  </td>
                  <td>
                    <select
                      value={r.status}
                      onChange={(e) =>
                        handleStatusChange(
                          r.report_id,
                          e.target.value,
                          r.accounts_id
                        )
                      }
                    >
                      <option value="Accepted">Accepted</option>
                      <option value="Ongoing">Ongoing</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default AdminDashboard;
