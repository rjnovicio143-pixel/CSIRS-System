import React, { useState, useRef, useEffect } from "react";
import "./admin_header.css";

function AdminHeader() {
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user")));
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const handleToggleDropdown = () => {
    setDropdownOpen((prev) => !prev);
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    setUser(null);
    window.location.href = "/"; // back to login
  };

  // close dropdown if clicking outside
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
    <header className="admin-header">
      {/* Left side — logo and system name */}
      <div className="admin-header-left">
        <img src="/images/logo.png" alt="CSIRS Logo" className="admin-logo" />
        <h2 className="admin-title">CSIRS Admin</h2>
      </div>

      {/* Right side — user profile + dropdown */}
      <div className="admin-header-right" ref={dropdownRef}>
        <div className="admin-user" onClick={handleToggleDropdown}>
         <img
                src={
                  user.profile_image
                    ? `http://localhost:8081${user.profile_image}`
                    : "/no-image.png"
                }
                alt="Profile"
                className="admin-avatar"
              />
          <span>{user?.fullname || user?.username || "Admin"}</span>
        </div>

        {dropdownOpen && (
          <div className="admin-dropdown">
            <ul>
              <li><button onClick={handleLogout}>Log Out</button></li>
            </ul>
          </div>
        )}
      </div>
    </header>
  );
}

export default AdminHeader;
