import React, { useEffect, useState } from "react";
import axios from "axios";

export default function SecurityNotification({ accounts_id }) {
  const [notifications, setNotifications] = useState([]);
  const [activeMenu, setActiveMenu] = useState(null);

  // Update notification count in localStorage and emit event for badge
  const updateNotifCount = (notifList) => {
    const unreadCount = notifList.filter((n) => n.read === 0).length;
    localStorage.setItem("notifCount", unreadCount);
    window.dispatchEvent(
      new CustomEvent("notifCountUpdated", { detail: unreadCount })
    );
  };

  // Fetch all notifications
  const fetchNotifications = async () => {
    if (!accounts_id) return;
    try {
      const res = await axios.get(
        `http://localhost:8081/notifications/${accounts_id}`
      );
      if (res.data?.status === "success") {
        const notifs = res.data.notifications || [];
        setNotifications(notifs);
        updateNotifCount(notifs);
      }
    } catch (err) {
      console.error("Error loading notifications:", err);
    }
  };

  // Auto-refresh notifications every 10 seconds
  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 1000);
    return () => clearInterval(interval);
  }, [accounts_id]);

  // Mark as read/unread
  const handleMarkAsRead = async (noteId, readStatus) => {
    try {
      await axios.put(
        `http://localhost:8081/notifications/mark-read/${noteId}`,
        { read: readStatus }
      );
      const updated = notifications.map((note) =>
        note.id === noteId ? { ...note, read: readStatus ? 1 : 0 } : note
      );
      setNotifications(updated);
      setActiveMenu(null);
      updateNotifCount(updated);
    } catch (err) {
      console.error("Error updating notification status:", err);
    }
  };

  // Delete notification
  const handleDeleteNotification = async (noteId) => {
    try {
      await axios.delete(`http://localhost:8081/notifications/${noteId}`);
      const updated = notifications.filter((note) => note.id !== noteId);
      setNotifications(updated);
      setActiveMenu(null);
      updateNotifCount(updated);
    } catch (err) {
      console.error("Error deleting notification:", err);
    }
  };

  return (
    <div className="notifications-page">
      <h2>🔔 Notifications</h2>
      {notifications.length > 0 ? (
        <div className="notifications-list">
          {notifications.map((note) => (
            <div
              key={note.id}
              className={`notification-card ${!note.read ? "unread" : ""}`}
            >
              <div className="notif-icon">
                {!note.read && <span className="unread-dot"></span>} 📩
              </div>
              <div
                className="notif-content"
                onClick={() => handleMarkAsRead(note.id, true)}
              >
                <p className="notif-message">{note.message}</p>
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
  );
}
