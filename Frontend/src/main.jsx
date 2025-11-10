import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// ✅ Import your pages
import Login from "./login_page/login";
import Home from "./home_page/Home";
import Report from "./report_page/report";
import AdminDashboard from "./admin_page/adminDashboard";
import AdminLayout from "./admin_sidebar/Adminlayout";
import SummaryPage from "./admin_page/summaryPage";
import ManageUsers from "./admin_page/manageUsers";
import SecurityDashboard from "./security_page/securityDashboard";
import Notifications from "./notification_page/notifications";
import Inbox from "./inbox_page/report_inbox";
import ProfilePage from "./profile_page/profile_page";
import AccountSettings from "./admin_page/account_setting";
import GraphReports from "./admin_page/reportGraph"; // ✅ Graph Page

// ✅ Render everything
ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <Routes>
      {/* 🌐 Public Routes */}
      <Route path="/" element={<Login />} />
      <Route path="/login" element={<Login />} />
      <Route path="/home" element={<Home />} />
      <Route path="/report" element={<Report />} />
      <Route path="/inbox" element={<Inbox />} />
      <Route path="/notification" element={<Notifications />} />
      <Route path="/profile" element={<ProfilePage />} />

      {/* 🧠 Security Officer Route */}
      <Route path="/security" element={<SecurityDashboard />} />

      {/* 🧑‍💼 Admin routes with sidebar layout */}
      <Route
        path="/admin/*"
        element={
          <AdminLayout>
            <Routes>
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="summary" element={<SummaryPage />} />
              <Route path="users" element={<ManageUsers />} />
              <Route path="graph" element={<GraphReports />} /> {/* ✅ Added Graph Route */}
              <Route
                path="account-settings"
                element={
                  <AccountSettings
                    user={JSON.parse(localStorage.getItem("user"))}
                  />
                }
              />
              {/* Default Redirect */}
              <Route path="*" element={<Navigate to="dashboard" replace />} />
            </Routes>
          </AdminLayout>
        }
      />
    </Routes>
  </BrowserRouter>
);
