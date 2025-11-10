import React, { useEffect, useState } from "react";
import AdminHeader from "./adminHeader";
import "./manageuser.css";

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fullname, setFullname] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [message, setMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [popup, setPopup] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // 🌟 Modal confirm

  // ✅ Fetch all users
  const fetchUsers = async () => {
    try {
      const res = await fetch("http://localhost:8081/admin/users");
      const data = await res.json();
      if (Array.isArray(data)) {
        setUsers(data);
        setMessage("");
      } else {
        setMessage("⚠️ Failed to load users (invalid response).");
      }
    } catch (err) {
      console.error("Error fetching users:", err);
      setMessage("❌ Server error while loading users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // ✅ Popup message
  const showPopup = (text) => {
    setPopup(text);
    setTimeout(() => setPopup(null), 2500);
  };

  // ✅ Custom confirm modal
  const openConfirm = (text, onConfirm) => {
    setConfirmAction({ text, onConfirm });
  };

  // ✅ Add user
  const handleAddUser = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("http://localhost:8081/admin/add-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullname, username, password, role }),
      });

      const data = await res.json();
      if (data.status === "success") {
        showPopup("✅ User added successfully!");
        setFullname("");
        setUsername("");
        setPassword("");
        setRole("user");
        fetchUsers();
      } else {
        showPopup(`❌ ${data.error || "Failed to add user."}`);
      }
    } catch {
      showPopup("❌ Network or server error.");
    }
  };

  // 📴 Deactivate
  const handleDeactivate = (id) =>
    openConfirm(`Deactivate user #${id}?`, async () => {
      const res = await fetch(`http://localhost:8081/admin/deactivate-user/${id}`, {
        method: "PATCH",
      });
      const data = await res.json();
      if (data.status === "success") {
        showPopup(`🟠 User #${id} deactivated.`);
        fetchUsers();
      } else showPopup("❌ Failed to deactivate.");
    });

  // ♻️ Activate
  const handleActivate = (id) =>
    openConfirm(`Activate user #${id}?`, async () => {
      const res = await fetch(`http://localhost:8081/admin/activate-user/${id}`, {
        method: "PATCH",
      });
      const data = await res.json();
      if (data.status === "success") {
        showPopup(`✅ User #${id} activated.`);
        fetchUsers();
      } else showPopup("❌ Failed to activate.");
    });

  // 🗑️ Delete
  const handleDelete = (id) =>
    openConfirm(`⚠️ Permanently delete user #${id}?`, async () => {
      const res = await fetch(`http://localhost:8081/admin/delete-user/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.status === "success") {
        showPopup(`🗑️ User #${id} deleted.`);
        fetchUsers();
      } else showPopup("❌ Failed to delete user.");
    });

  // 🔍 Filter users
  const filteredUsers = users.filter(
    (u) =>
      u.fullname.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <AdminHeader />
      <div className="manage-users">
        <h1>👥 Manage Users</h1>

        {popup && <div className="popup">{popup}</div>}

        {/* Add User */}
        <form className="add-user-form" onSubmit={handleAddUser}>
          <input
            type="text"
            placeholder="Full Name"
            value={fullname}
            onChange={(e) => setFullname(e.target.value)}
            required
          />
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="admin">Admin</option>
            <option value="security">Security Officer</option>
            <option value="user">User</option>
          </select>
          <button type="submit" className="add-btns">➕ Add</button>
        </form>

        {/* Search Bar */}
        <div className="search-container">
          <input
            type="text"
            className="search-bar"
            placeholder="🔍 Search by name, username, or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

          {/* Table */}
          {loading ? (
            <p>⏳ Loading users...</p>
          ) : filteredUsers.length === 0 ? (
            <p>No users found.</p>
          ) : (
            <div className="table-container">
              <table className="user-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Full Name</th>
                    <th>Username</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => (
                    <tr key={u.accounts_id}>
                      <td>{u.accounts_id}</td>
                      <td>{u.fullname}</td>
                      <td>{u.username}</td>
                      <td>{u.role}</td>
                      <td>{u.is_active ? "🟢 Active" : "🔴 Inactive"}</td>
                      <td className="actions">
                        {u.is_active ? (
                          <button
                            className="deactivate-btn"
                            onClick={() => handleDeactivate(u.accounts_id)}
                          >
                            📴 Deactivate
                          </button>
                        ) : (
                          <button
                            className="activate-btn"
                            onClick={() => handleActivate(u.accounts_id)}
                          >
                            ♻️ Activate
                          </button>
                        )}
                        <button
                          className="delete-btn"
                          onClick={() => handleDelete(u.accounts_id)}
                        >
                          ❌ Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          
        {/* Confirm Modal */}
        {confirmAction && (
          <div className="confirm-overlay">
            <div className="confirm-box">
              <div className="confirm-header">⚠️ Confirmation</div>
              <p>{confirmAction.text}</p>
              <div className="confirm-buttons">
                <button
                  className="confirm-yes"
                  onClick={() => {
                    confirmAction.onConfirm();
                    setConfirmAction(null);
                  }}
                >
                  Yes
                </button>
                <button
                  className="confirm-no"
                  onClick={() => setConfirmAction(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
