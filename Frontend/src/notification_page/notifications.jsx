import React, { useEffect, useState } from "react";
import Navbar from "../navigation_bar/nav_bar";
import axios from "axios";
import "./notifications.css"


export default function Notifications() {
  const user = JSON.parse(localStorage.getItem("user"));
  const accounts_id = user ? user.accounts_id : null;
  const [notifications, setNotifications] = useState([]);
  const [activeMenu, setActiveMenu] = useState(null);

  // Utility function to sync notif count with Navbar instantly
  const updateNotifCount = (notifList) => {
    const unreadCount = notifList.filter((n) => n.read === 0).length;
    localStorage.setItem("notifCount", unreadCount);
    window.dispatchEvent(new CustomEvent("notifCountUpdated", { detail: unreadCount }));
  };

  // Close dropdown if clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".notif-menu")) {
        setActiveMenu(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch all notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      if (!accounts_id) return;
      try {
        const res = await axios.get(`http://localhost:8081/notifications/${accounts_id}`);
        if (res.data?.status === "success") {
          const notifs = res.data.notifications || [];
          setNotifications(notifs);
          updateNotifCount(notifs);
        }
      } catch (err) {
        console.error("Error loading notifications:", err);
      }
    };
    fetchNotifications();
  }, [accounts_id]);

  // Mark as read/unread
  const handleMarkAsRead = async (noteId, readStatus) => {
    try {
      await axios.put(`http://localhost:8081/notifications/mark-read/${noteId}`, { read: readStatus });
      const updated = notifications.map((note) =>
        note.id === noteId ? { ...note, read: readStatus ? 1 : 0 } : note
      );
      setNotifications(updated);
      setActiveMenu(null);
      updateNotifCount(updated); // 🔥 sync instantly
    } catch (err) {
      console.error("Error updating notification status:", err);
    }
  };

  // Delete one notification
  const handleDeleteNotification = async (noteId) => {
    try {
      await axios.delete(`http://localhost:8081/notifications/${noteId}`);
      const updated = notifications.filter((note) => note.id !== noteId);
      setNotifications(updated);
      setActiveMenu(null);
      updateNotifCount(updated); // 🔥 sync instantly
    } catch (err) {
      console.error("Error deleting notification:", err);
    }
  };

  return (
    <>
      <Navbar />
      <div className="notifications-page">
        <div className="notif-header">
          <h2>🔔 Notifications</h2>
        </div>

        {notifications.length > 0 ? (
          <div className="notifications-list">
            {notifications.map((note) => (
              <div
                className={`notification-card ${!note.read ? "unread" : ""}`}
                key={note.id}
              >
                <div className="notif-icon">
                  {!note.read && <span className="unread-dot"></span>}
                  📩
                </div>

                <div
                  className="notif-content"
                  onClick={() => handleMarkAsRead(note.id, true)}
                >
                  <p className="notif-message">
                    {note.message || "No message provided"}
                  </p>
                  <span className="notif-time">
                    {new Date(note.created_at).toLocaleString()}
                  </span>
                </div>

                <div className="notif-menu">
                  <span
                    className="three-dots"
                    onClick={() =>
                      setActiveMenu(activeMenu === note.id ? null : note.id)
                    }
                  >
                    ⋮
                  </span>
                  {activeMenu === note.id && (
                    <div className="menu-dropdown">
                      <button
                        onClick={() => handleMarkAsRead(note.id, !note.read)}
                      >
                        Mark as {note.read ? "Unread" : "Read"}
                      </button>
                      <button onClick={() => handleDeleteNotification(note.id)}>
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="no-notif">No notifications yet 🎉</p>
        )}
      </div>
    </>
  );
}
