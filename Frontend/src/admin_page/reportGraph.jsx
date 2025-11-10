import React, { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
} from "recharts";
import "./reportGraph.css";
import AdminHeader from "./adminHeader";

export default function ReportGraph() {
  const [data, setData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [range, setRange] = useState("day");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);

   fetch(`http://localhost:8081/incident_reports/statistics?range=${range}`)
      .then((res) => res.json())
      .then((resData) => {
        if (resData.status === "success") {
          setData(resData.data || []);
          setCategories(resData.categories || []);
        } else {
          setData([]);
          setCategories([]);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching stats:", err);
        setData([]);
        setCategories([]);
        setLoading(false);
      });
  }, [range]);

  return (
    <>
    <AdminHeader/>
    <div className="graph-wrapper">
      <div className="graph-header">
        <h2>📊 Incident Reports Overview ({range.toUpperCase()})</h2>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
        >
          <option value="day">Today (Last 7 Days)</option>
          <option value="week">This Week (Last 8 Weeks)</option>
          <option value="month">This Month (Last 6 Months)</option>
          <option value="year">This Year (Last 3 Years)</option>
        </select>
      </div>

      {loading ? (
        <p className="loading">Loading chart...</p>
      ) : data.length === 0 ? (
        <p className="no-data">No reports found for this range.</p>
      ) : (
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time_label" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Legend />
            {categories.map((cat, index) => (
              <Bar
                key={cat}
                dataKey={cat}
                fill={`hsl(${index * 55}, 65%, 50%)`}
                radius={[8, 8, 0, 0]}
                animationDuration={800}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
    </>
  
  );
}
