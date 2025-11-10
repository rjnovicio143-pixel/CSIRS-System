import React from "react";
import { NavLink } from "react-router-dom";
import { LayoutDashboard, FileText, Users, BarChart2, Settings } from "lucide-react";
import "./adminSidebar.css";

export default function AdminSidebar({ user }) {
  return (
    <div className="admin-sidebar">
      {/* Profile Section */}
      {user && (
        <div className="sidebar-profile">
          <img
                src={
                  user.profile_image
                    ? `http://localhost:8081${user.profile_image}`
                    : "/no-image.png"
                }
                alt="Profile"
                className="user-avatar"
              />
          <div className="profile-info">
            <h4>{user.fullname || "Admin User"}</h4>
            <p>{user.role || "Administrator"}</p>
          </div>
        </div>
      )}

      {/* Sidebar Title */}
      <div className="sidebar-title">Admin Panel</div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <NavLink to="/admin/dashboard" className="nav-item">
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </NavLink>

        <NavLink to="/admin/summary" className="nav-item">
          <FileText size={20} />
          <span>Summary of Reports</span>
        </NavLink>

        <NavLink to="/admin/users" className="nav-item">
          <Users size={20} />
          <span>Manage Users</span>
        </NavLink>

        <NavLink to="/admin/graph" className="nav-item">
          <BarChart2 size={20} />
          <span>Graph Reports</span>
        </NavLink>

        <NavLink to="/admin/account-settings" className="nav-item">
          <Settings size={20} />
          <span>Account Settings</span>
        </NavLink>
      </nav>
    </div>
  );
}
