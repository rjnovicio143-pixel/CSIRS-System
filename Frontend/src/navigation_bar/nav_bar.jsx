import React, { useState, useEffect, useRef } from "react";
import "./nav_bar.css";
import axios from "axios";
import { useNavigate } from "react-router-dom";

function Navbar() {
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user")));
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Redirect to login if user is not logged in
  useEffect(() => {
    if (!user) {
      navigate("/"); // redirect to login
    }
  }, [user, navigate]);

  // Load unread notification count
  useEffect(() => {
    const fetchNotifCount = async () => {
      if (!user?.accounts_id) return;
      try {
        const res = await axios.get(
          `http://localhost:8081/notifications/${user.accounts_id}`
        );

        if (res.data?.status === "success") {
          // Count only unread notifications (read === 0)
          const unreadCount = res.data.notifications.filter(
            (note) => note.read === 0
          ).length;
          setNotifCount(unreadCount);

          // Store it so it syncs even when navigating pages
          localStorage.setItem("notifCount", unreadCount);
        }
      } catch (err) {
        console.error("Error fetching notifications:", err);
      }
    };

    fetchNotifCount();

    // Auto-refresh every 3 seconds
    const interval = setInterval(fetchNotifCount, 100);
    return () => clearInterval(interval);
  }, [user]);

  // Sync notif count if it was updated in Notifications page
  useEffect(() => {
    const savedCount = localStorage.getItem("notifCount");
    if (savedCount) setNotifCount(parseInt(savedCount));
  }, []);

  const handleToggleDropdown = () => {
    setDropdownOpen((prev) => !prev);
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("notifCount");
    setUser(null);
    navigate("/");
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <nav className="navbar">
      {/* Left Logo */}
      <div className="nav-logo" onClick={() => navigate("/home")}>
        CSIRS
      </div>

      {/* Center Links */}
      <ul className="nav-links">
        <li>
          <a href="/home">Home</a>
        </li>
        <li>
          <a href="/report">Report</a>
        </li>
        <li>
          <a href="/inbox">Inbox</a>
        </li>
        <li>
          <a href="/about">About</a>
        </li>
      </ul>

      {/* Right Section */}
      {user && (
        <div className="nav-right" ref={dropdownRef}>
          {/* Notification Bell */}
          <div
            className="nav-notif"
            onClick={() => navigate("/notification")}
            title="View Notifications"
          >
            🔔
            {notifCount > 0 && (
              <span className="notif-badge">{notifCount}</span>
            )}
          </div>

          {/* User Dropdown */}
          <div className="nav-user">
            <div className="user-name" onClick={handleToggleDropdown}>
              <img
                src={
                  user.profile_image
                    ? `http://localhost:8081${user.profile_image}`
                    : "/no-image.png"
                }
                alt="Profile"
                className="user-avatar"
              />
              {user.username}
            </div>

            {dropdownOpen && (
              <div className="user-dropdown">
                <ul>
                  <li>
                    <a href="/profile">My Profile</a>
                  </li>
                  <li>
                    <button onClick={handleLogout}>Log Out</button>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

export default Navbar;
