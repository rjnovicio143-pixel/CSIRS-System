import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../navigation_bar/nav_bar";
import "./report.css";
import axios from "axios";

function Report() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));
  const accounts_id = user ? user.accounts_id : null;

  // Redirect if not logged in
  useEffect(() => {
    if (!user) navigate("/");
  }, [user, navigate]);

  const [formData, setFormData] = useState({
    category: [],
    otherCategory: "",
    location: "",
    description: "",
    phone: "",
    email: "",
    anonymous: false,
    evidence: null,
    status: "Pending",
  });

  const [notifications, setNotifications] = useState([]);
  const [errors, setErrors] = useState({});

  // Load notifications safely
  useEffect(() => {
    const fetchNotifications = async () => {
      if (!accounts_id) return;
      try {
        const res = await axios.get(`http://localhost:8081/notifications/${accounts_id}`);
        if (res.data?.status === "success") {
          setNotifications(res.data.notifications || []);
        }
      } catch (err) {
        console.error("❌ Error loading notifications:", err);
        setNotifications([]);
      }
    };
    fetchNotifications();
  }, [accounts_id]);

  const handleCategoryChange = (e) => {
    const { value, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      category: checked
        ? [...prev.category, value]
        : prev.category.filter((c) => c !== value),
    }));
  };

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : type === "file" ? files[0] : value,
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (formData.category.length === 0) {
      newErrors.category = "Please select at least one category.";
    }

    if (!formData.location) {
      newErrors.location = "Location is required.";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Description cannot be empty.";
    }

    if (!formData.evidence) {
      newErrors.evidence = "Please attach an image or file as evidence.";
    }

    if (!formData.anonymous) {
      if (!formData.phone.trim()) {
        newErrors.phone = "Phone number is required (or check Anonymous).";
      }
      if (!formData.email.trim()) {
        newErrors.email = "Email is required (or check Anonymous).";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ✅ NORMAL REPORT SUBMIT
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!accounts_id) {
      alert("⚠️ You must be logged in to submit a report.");
      return;
    }

    if (!validateForm()) {
      alert("⚠️ Please complete all required fields before submitting.");
      return;
    }

    try {
      const data = new FormData();
      data.append("accounts_id", accounts_id);
      data.append("category", formData.category.join(", "));
      data.append("other_category", formData.otherCategory);
      data.append("location", formData.location);
      data.append("description", formData.description);
      data.append("phone", formData.phone);
      data.append("email", formData.email);
      data.append("anonymous", formData.anonymous ? "true" : "false");
      data.append("status", "Pending");
      if (formData.evidence) data.append("evidence_file", formData.evidence);

      const res = await axios.post("http://localhost:8081/incident_reports", data);

      if (res.data?.status === "success") {
        alert("✅ Report submitted successfully!");

        const notifRes = await axios.get(`http://localhost:8081/notifications/${accounts_id}`);
        if (notifRes.data?.status === "success") {
          setNotifications(notifRes.data.notifications || []);
        }

        setFormData({
          category: [],
          otherCategory: "",
          location: "",
          description: "",
          phone: "",
          email: "",
          anonymous: false,
          evidence: null,
          status: "Pending",
        });
        setErrors({});
      } else {
        alert("❌ Failed to submit report. Please try again.");
      }
    } catch (err) {
      console.error("Error submitting report:", err.response || err);
      alert("⚠️ Server error while submitting report.");
    }
  };

// 🚨 EMERGENCY REPORT FUNCTION
const handleEmergencySubmit = async () => {
  if (!accounts_id) {
    alert("⚠️ You must be logged in to send an emergency report.");
    return;
  }

  // ✅ Check location field — highlight and show error like normal submit
  if (!formData.location || formData.location.trim() === "") {
    setErrors((prev) => ({
      ...prev,
      location: "Location is required before sending an emergency report.",
    }));
    alert("⚠️ Please select a location before submitting an emergency report.");
    return;
  } else {
    // clear previous location error if fixed
    setErrors((prev) => {
      const { location, ...rest } = prev;
      return rest;
    });
  }

  try {
    const data = new FormData();
    data.append("accounts_id", accounts_id);
    data.append("category", "Critical Emergency");
    data.append("other_category", "");
    data.append("location", formData.location);
    data.append("description", formData.description || "Immediate emergency report triggered.");
    data.append("phone", formData.phone || "N/A");
    data.append("email", formData.email || "N/A");
    data.append("anonymous", formData.anonymous ? "true" : "false");
    data.append("status", "Immediate Response Needed");

    const res = await axios.post("http://localhost:8081/incident_reports", data);

    if (res.data?.status === "success") {
      alert(
        "🚨 Critical Emergency Report Sent!\n\nPlease contact emergency services immediately:\n" +
          "Campus Security: 0999-123-4567\n" +
          "Local Police: 911\n" +
          "Medical Assistance: 0922-765-4321"
      );

      // ✅ Fetch updated notifications immediately
      const notifRes = await axios.get(`http://localhost:8081/notifications/${accounts_id}`);
      if (notifRes.data?.status === "success") {
        setNotifications(notifRes.data.notifications || []);
      }

      // ✅ Reset form
      setFormData({
        category: [],
        otherCategory: "",
        location: "",
        description: "",
        phone: "",
        email: "",
        anonymous: false,
        evidence: null,
        status: "Pending",
      });
      setErrors({});

      // ✅ Optional: force refresh after 1 second to update live
      // window.location.reload(); // uncomment if you prefer full refresh
    } else {
      alert("❌ Failed to send emergency report. Please try again.");
    }
  } catch (err) {
    console.error("Error submitting emergency report:", err);
    alert("❌ Failed to send emergency report. Please try again.");
  }
};



  const handleClearNotifications = async () => {
    if (!accounts_id) return;
    try {
      await axios.delete(`http://localhost:8081/notifications/${accounts_id}`);
      setNotifications([]);
    } catch (err) {
      console.error("Error clearing notifications:", err);
    }
  };

  return (
    <>
      <Navbar />
      <div className="report-page">
        <h2 className="report-title">Submit a Report</h2>
        <div className="report-container">
          <form className="report-form" onSubmit={handleSubmit}>
            <div className="form-section">
              <h3>Category:</h3>
              {["Lost Item", "Theft", "Physical Harassment", "Verbal Abuse", "Non-critical Health Problems", "Others"].map((cat) => (
                <label key={cat}>
                  <input
                    type="checkbox"
                    value={cat}
                    onChange={handleCategoryChange}
                    checked={formData.category.includes(cat)}
                  />
                  {cat}
                </label>
              ))}
              {errors.category && <p className="error-message">{errors.category}</p>}

              {formData.category.includes("Others") && (
                <textarea
                  name="otherCategory"
                  placeholder="Describe if others..."
                  value={formData.otherCategory}
                  onChange={handleChange}
                />
              )}
            </div>

            <div className="form-section">
              <h3>Location:</h3>
              <select
                name="location"
                value={formData.location}
                onChange={handleChange}
                className={errors.location ? "error" : ""}
              >
                <option value="">Select location</option>
                <option>Main Gate</option>
                <option>Library</option>
                <option>Classroom</option>
                <option>Other</option>
              </select>
              {errors.location && <p className="error-message">{errors.location}</p>}
            </div>

            <div className="form-section">
              <h3>Description:</h3>
              <textarea
                name="description"
                placeholder="Describe the incident..."
                value={formData.description}
                onChange={handleChange}
                className={errors.description ? "error" : ""}
              />
              {errors.description && <p className="error-message">{errors.description}</p>}
            </div>

            <div className="form-section">
              <h3>Evidence:</h3>
              <input
                type="file"
                name="evidence"
                accept="image/*,application/pdf"
                onChange={handleChange}
                className={errors.evidence ? "error" : ""}
              />
              {errors.evidence && <p className="error-message">{errors.evidence}</p>}
            </div>

            <div className="form-section follow-up">
              <h3>For follow-ups:</h3>
              <input
                type="text"
                name="phone"
                placeholder="Phone"
                value={formData.phone}
                onChange={handleChange}
                className={errors.phone ? "error" : ""}
              />
              {errors.phone && <p className="error-message">{errors.phone}</p>}

              <input
                type="email"
                name="email"
                placeholder="Email"
                value={formData.email}
                onChange={handleChange}
                className={errors.email ? "error" : ""}
              />
              {errors.email && <p className="error-message">{errors.email}</p>}
            </div>

            <label className="anonymous">
              <input
                type="checkbox"
                name="anonymous"
                checked={formData.anonymous}
                onChange={handleChange}
              />
              Report as anonymous
            </label>

            <div className="form-footer">
              <button type="submit" className="submit-btn">Submit</button>
              <button
                type="button"
                className="emergency-btn"
                onClick={handleEmergencySubmit}
              >
                🚨 For Critical Emergencies
              </button>
            </div>
          </form>

          <div className="report-notifications">
            <h3>Notifications</h3>
            <div className="report-notifications-content">
              {notifications?.length > 0 ? (
                <ul>
                  {notifications.map((note) => (
                    <li key={note.id}>{note.message || "No message provided"}</li>
                  ))}
                </ul>
              ) : (
                <p>No notifications yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Report;
