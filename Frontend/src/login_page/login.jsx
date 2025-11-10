import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./login.css";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showDeactivatedPopup, setShowDeactivatedPopup] = useState(false); // 🚨 new state
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user) {
      if (user.role === "admin") navigate("/admin");
      else if (user.role === "security_officer" || user.role === "security") navigate("/security");
      else navigate("/home");
    }
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setMessage("⚠️ Please enter username and password");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const res = await fetch("http://localhost:8081/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      console.log("Login response:", data);

      // 🚫 Show popup if account is inactive
      if (data?.status === "inactive") {
        setShowDeactivatedPopup(true);
        setLoading(false);
        return;
      }

      if (data?.status === "success" && data.user) {
        localStorage.setItem("user", JSON.stringify(data.user));
        setMessage(`✅ Login successful! Welcome, ${data.user.username}`);

        if (data.user.role === "admin") navigate("/admin");
        else if (data.user.role === "security_officer" || data.user.role === "security")
          navigate("/security");
        else navigate("/home");
      } else if (data?.status === "fail") {
        setMessage("❌ Invalid username or password");
      } else {
        setMessage("⚠️ Unexpected server response");
      }
    } catch (err) {
      console.error("Login error:", err);
      setMessage("⚠️ Server error, try again later");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <img src="/images/logo1.png" alt="Logo" className="login-logo" />
        <h2>Login to your account</h2>
        <form onSubmit={handleLogin}>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
        {message && <p className="login-message">{message}</p>}
      </div>

      {/* 📢 Deactivated Account Popup */}
      {showDeactivatedPopup && (
        <div className="popup-overlay">
          <div className="popup-content">
            <h2>🚫 Account Deactivated</h2>
            <p>Your account has been deactivated by the admin.</p>
            <p>Please contact support or the administrator to regain access.</p>
            <button onClick={() => setShowDeactivatedPopup(false)}>OK</button>
          </div>
        </div>
      )}

      <div className="right-text">
        <h1>CAMPUS SAFETY INCIDENT REPORTING SYSTEM</h1>
        <h2>Spill the tea for your safety. Help ensure the safety of the campus through reports.</h2>
        <p>Developed by RJ-Company</p>
      </div>
    </div>
  );
}

export default Login;
