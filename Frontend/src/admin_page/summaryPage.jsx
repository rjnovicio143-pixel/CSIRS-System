import React, { useEffect, useState } from "react";
import "./summary.css";
import AdminHeader from "./adminHeader";

export default function SummaryPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedCategory, setExpandedCategory] = useState(null);

  useEffect(() => {
    fetch("http://localhost:8081/admin/reports")
      .then((res) => res.json())
      .then((data) => {
        if (data.status === "success") setReports(data.reports);
      })
      .catch((err) => console.error("Error fetching reports:", err))
      .finally(() => setLoading(false));
  }, []);

  const categories = [...new Set(reports.map((r) => r.category))];

  const toggleCategory = (cat) => {
    setExpandedCategory(expandedCategory === cat ? null : cat);
  };

  return (
    <>
    <AdminHeader/>

    <div className="summary-page">
      <h1 className="summary-title">📊 Summary of Reports</h1>

      {loading ? (
        <p>Loading reports...</p>
      ) : (
        <>
          <div className="card-grid">
            {categories.map((cat, index) => (
              <div
                key={index}
                className={`summary-card ${
                  expandedCategory === cat ? "active" : ""
                }`}
                onClick={() => toggleCategory(cat)}
              >
                <h3>{cat}</h3>
                <p>
                  {
                    reports.filter((r) => r.category === cat).length
                  }{" "}
                  reports
                </p>
              </div>
            ))}
          </div>

          {expandedCategory && (
            <div className="category-details">
              <h2>{expandedCategory} Reports</h2>
              <table className="summary-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Reporter</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {reports
                    .filter((r) => r.category === expandedCategory)
                    .map((r) => (
                      <tr key={r.report_id}>
                        <td>{r.report_id}</td>
                        <td>{r.username || "Anonymous"}</td>
                        <td>{r.location}</td>
                        <td className={`status ${r.status.toLowerCase()}`}>
                          {r.status}
                        </td>
                        <td>{new Date(r.created_at).toLocaleString()}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
    </>
  );
}
