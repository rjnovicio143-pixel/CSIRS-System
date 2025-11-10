// ✅ IMPORTS
const express = require('express');
const mysql = require('mysql');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs'); // ✅ Added for password hashing

const app = express();

// ✅ MIDDLEWARE
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ✅ Ensure uploads folder exists
if (!fs.existsSync('./uploads')) {
  fs.mkdirSync('./uploads');
  console.log("📁 Created 'uploads' folder.");
}

// ✅ DATABASE CONNECTION
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'csirs_db'
});

db.connect((err) => {
  if (err) console.error("❌ Database connection failed:", err);
  else console.log("✅ Connected to MySQL database.");
});


// ✅ LOGIN API (with password check + inactive account restriction)
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  const sql = "SELECT * FROM accounts WHERE username = ?";
  db.query(sql, [username], async (err, result) => {
    if (err) return res.status(500).json({ status: "error", error: err.sqlMessage });
    if (result.length === 0) return res.json({ status: "fail" });

    const user = result[0];
    let validPass = false;

    try {
      // ✅ Detect if password in DB is hashed (starts with "$2a$" or "$2b$")
      if (user.password.startsWith("$2a$") || user.password.startsWith("$2b$")) {
        validPass = await bcrypt.compare(password, user.password);
      } else {
        // ⚠️ Legacy (non-hashed) password check
        validPass = password === user.password;
      }
    } catch (error) {
      console.error("Password comparison error:", error);
      return res.status(500).json({ status: "error", message: "Password check failed" });
    }

    // 🚫 Invalid password
    if (!validPass) return res.json({ status: "fail" });

    // 🚫 Inactive account check
    if (user.is_active === 0) {
      return res.status(403).json({
        status: "inactive",
        message: "Your account has been deactivated by the admin.",
      });
    }

    // ✅ Record login activity
    const logSql = `
      INSERT INTO activities (accounts_id, action, module, details, datetime)
      VALUES (?, 'LOGIN', 'AUTH', 'User logged in successfully', NOW())
    `;
    db.query(logSql, [user.accounts_id], (logErr) => {
      if (logErr) console.error("Activity log error:", logErr);
    });

    // ✅ Redirect based on role
    let redirect = "user";
    if (user.role === "admin") redirect = "admin";
    else if (user.role === "security_officer" || user.role === "security") redirect = "security";

    delete user.password; // remove password before sending

    return res.json({ status: "success", user, redirect });
  });
});

// ✅ MULTER SETUP
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname)
});
const upload = multer({ storage });


// ✅ SUBMIT INCIDENT REPORT
app.post("/incident_reports", upload.single("evidence_file"), (req, res) => {
  try {
    const {
      category = "Others",
      other_category = "",
      location,
      description,
      phone = "",
      email = "",
      anonymous = "false",
      accounts_id = null,
      status = "Pending"
    } = req.body;

    const evidence = req.file ? req.file.filename : null;

    if (!description || !location) {
      return res.status(400).json({ status: "error", error: "Description and location are required" });
    }

    const sql = `
      INSERT INTO incident_reports 
      (accounts_id, category, other_category, location, description, phone, email, anonymous, evidence_file, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `;

    db.query(sql, [
      accounts_id,
      category,
      other_category,
      location,
      description,
      phone,
      email,
      anonymous === "true" ? 1 : 0,
      evidence,
      status
    ], (err, result) => {
      if (err) {
        console.error("❌ Insert report error:", err);
        return res.status(500).json({ status: "error", error: err.sqlMessage });
      }

      if (accounts_id) {
        const message = `✅ Your report on "${category}" has been submitted successfully.`;
        db.query(
          "INSERT INTO notifications (accounts_id, message, type) VALUES (?, ?, 'Report')",
          [accounts_id, message],
          (notifErr) => {
            if (notifErr) console.error("⚠️ Failed to save notification:", notifErr);
          }
        );
      }

      return res.json({ status: "success", id: result.insertId });
    });

  } catch (err) {
    console.error("❌ Unexpected server error:", err);
    return res.status(500).json({ status: "error", error: err.message });
  }
});
// FOR CANCEL ON REPORT IF THE USER WANT TO CANCEL
// ✅ Update report status (Cancel)
app.put("/reports/:id", (req, res) => {
  const report_id = req.params.id;
  const { status } = req.body;

  const sql = "UPDATE incident_reports SET status = ?, updated_at = NOW() WHERE report_id = ?";
  db.query(sql, [status, report_id], (err, result) => {
    if (err) {
      console.error("❌ Error updating report:", err);
      return res.status(500).json({ status: "error", message: "Failed to update report" });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ status: "error", message: "Report not found" });
    }

    console.log(`✅ Report ${report_id} updated to status: ${status}`);
    return res.json({ status: "success", message: "Report updated successfully" });
  });
});



//FOR USER IF WANT TO DELETE THE REJECTECTED AND CANCEL REPORT
// ✅ Delete report by ID
app.delete("/reports/:id", (req, res) => {
  const report_id = req.params.id;

  const sql = "DELETE FROM incident_reports WHERE report_id = ?";
  db.query(sql, [report_id], (err, result) => {
    if (err) {
      console.error("Error deleting report:", err);
      return res.status(500).json({ status: "error", message: "Failed to delete report" });
    }
    return res.json({ status: "success", message: "Report deleted successfully" });
  });
});



// ✅ ADMIN ROUTES
app.get("/admin/reports", (req, res) => {
  const sql = `
    SELECT 
      ir.report_id,
      ir.accounts_id,
      ir.category,
      ir.other_category,
      ir.location,
      ir.description,
      ir.status,
      ir.created_at,
      a.username
    FROM incident_reports ir
    LEFT JOIN accounts a ON ir.accounts_id = a.accounts_id
    ORDER BY ir.created_at DESC
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json({ status: "error", error: err });

    const formatted = result.map((r) => ({
      ...r,
      category: r.other_category ? `${r.category}, ${r.other_category}` : r.category
    }));

    res.json({ status: "success", reports: formatted });
  });
});

app.put("/admin/report/:id", (req, res) => {
  const { id } = req.params;
  const { status, accounts_id } = req.body;

  db.query("UPDATE incident_reports SET status = ?, updated_at = NOW() WHERE report_id = ?", 
    [status, id], (err) => {
      if (err) return res.status(500).json({ status: "error", error: err.sqlMessage });

      if (accounts_id) {
        const message = `📢 Your report #${id} status has been updated to "${status}".`;
        db.query(
          "INSERT INTO notifications (accounts_id, message, type) VALUES (?, ?, 'Status Update')",
          [accounts_id, message],
          (notifErr) => {
            if (notifErr) console.error("⚠️ Failed to save notification:", notifErr);
          }
        );
      }

      res.json({ status: "success" });
    });
});


// ✅ SECURITY OFFICER ROUTES
app.get("/security/reports", (req, res) => {
  const sql = `
    SELECT 
      ir.report_id,
      ir.accounts_id,
      ir.category,
      ir.other_category,
      ir.location,
      ir.description,
      ir.status,
      ir.created_at,
      ir.anonymous,
      ir.evidence_file,
      a.username,
      a.fullname
    FROM incident_reports ir
    LEFT JOIN accounts a ON ir.accounts_id = a.accounts_id
    ORDER BY ir.created_at DESC
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json({ status: "error", error: err });

    const formatted = result.map((r) => ({
      ...r,
      category: r.other_category ? `${r.category}, ${r.other_category}` : r.category,
    }));

    res.json({ status: "success", reports: formatted });
  });
});

// ✅ Update report status (Security Officer) + Notify user
app.put("/security/reports/:reportId", (req, res) => {
  const { reportId } = req.params;
  const { status, accounts_id } = req.body; // get user's id from body

  console.log("🟢 PUT /security/reports/:reportId called");
  console.log("Report ID:", reportId);
  console.log("Status:", status);
  console.log("User ID:", accounts_id);

  // 1️⃣ Update status
  const updateSql =
    "UPDATE incident_reports SET status = ?, updated_at = NOW() WHERE report_id = ?";
  db.query(updateSql, [status, reportId], (err, result) => {
    if (err) {
      console.error("❌ Database error:", err);
      return res.status(500).json({ status: "error", error: err });
    }

    if (result.affectedRows === 0) {
      return res.json({
        status: "error",
        message: "No report found with that ID",
      });
    }

    // 2️⃣ Create a notification message based on the action/status
    let message = "";

    switch (status) {
      case "Accepted":
        message = `✅ Your report #${reportId} has been accepted and forwarded to the admin.`;
        break;
      case "Rejected":
        message = `❌ Your report #${reportId} has been rejected by the Security Officer.`;
        break;
      case "Ongoing":
        message = `🔄 Your report #${reportId} is now being handled by security personnel.`;
        break;
      case "Solved":
        message = `🎉 Your report #${reportId} has been marked as solved. Thank you for your patience!`;
        break;
      case "Cancelled":
        message = `🚫 Your report #${reportId} has been cancelled.`;
        break;
      case "Immediate Response Needed":
        message = `🚨 Your report #${reportId} requires immediate response from security.`;
        break;
      default:
        message = `ℹ️ The status of your report #${reportId} has been updated to: ${status}.`;
    }

    // 3️⃣ Insert the notification into database
    const notifSql =
      "INSERT INTO notifications (accounts_id, message, type, created_at) VALUES (?, ?, 'Report', NOW())";
    db.query(notifSql, [accounts_id, message], (notifErr) => {
      if (notifErr) {
        console.error("⚠️ Failed to create notification:", notifErr);
        // continue even if notif insert fails
      }
    });

    // 4️⃣ Success response
    res.json({ status: "success", message: "Report updated and user notified" });
  });
});


// ✅ NOTIFICATIONS
app.get("/notifications/:accounts_id", (req, res) => {
  const { accounts_id } = req.params;
  if (!accounts_id) return res.status(400).json({ status: "error", error: "accounts_id required" });

  db.query(
    "SELECT * FROM notifications WHERE accounts_id = ? ORDER BY id DESC",
    [accounts_id],
    (err, result) => {
      if (err) return res.status(500).json({ status: "error", error: err.sqlMessage });
      res.json({ status: "success", notifications: result || [] });
    }
  );
});

//if user read 
app.put("/notifications/mark-read/:id", (req, res) => {
  const noteId = req.params.id;
  const { read } = req.body;

  const sql = "UPDATE notifications SET `read` = ? WHERE id = ?";
  db.query(sql, [read ? 1 : 0, noteId], (err, result) => {
    if (err) {
      console.error("Error updating read status:", err);
      return res.status(500).json({ status: "error", message: "Database error" });
    }

    // Check if any rows were affected (id existed)
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: "error", message: "Notification not found" });
    }

    res.json({ status: "success", message: "Notification updated" });
  });
});


// if user delete the notif
app.delete("/notifications/:id", (req, res) => {
  const { id } = req.params;

  db.query(
    "DELETE FROM notifications WHERE id = ?",
    [id],
    (err, result) => {
      if (err) return res.status(500).json({ status: "error", error: err.sqlMessage });
      res.json({ status: "success", message: "Notification deleted" });
    }
  );
});


// =========================
// 📍 FETCH ALL USERS
// =========================
app.get("/admin/users", (req, res) => {
const sql = "SELECT accounts_id, fullname, username, role, is_active FROM accounts";

  db.query(sql, (err, results) => {
    if (err) {
      console.error("❌ Error fetching users:", err.sqlMessage);
      return res.status(500).json({ error: err.sqlMessage });
    }
    console.log("✅ Users fetched:", results);
    res.json(results);
  });
});


// =========================
// 📍 ADD NEW USER (Hashed Password)
// =========================
app.post("/admin/add-user", async (req, res) => {
  try {
    const { fullname, username, password, role } = req.body;

    if (!fullname || !username || !password || !role) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const checkSql = "SELECT * FROM accounts WHERE username = ?";
    db.query(checkSql, [username], async (err, results) => {
      if (err) {
        console.error("❌ Error checking username:", err);
        return res.status(500).json({ error: "Database error" });
      }

      if (results.length > 0) {
        return res.status(400).json({ error: "Username already exists" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const insertSql =
        "INSERT INTO accounts (fullname, username, password, role) VALUES (?, ?, ?, ?)";
      db.query(insertSql, [fullname, username, hashedPassword, role], (err) => {
        if (err) {
          console.error("❌ Error inserting user:", err);
          return res.status(500).json({ error: "Failed to add user" });
        }

        console.log(`✅ Added new user: ${username}`);
        res.json({ status: "success" });
      });
    });
  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// =========================
// 📍 DEACTIVATE USER
// =========================
// 🗑️ Deactivate user (soft delete)
app.patch("/admin/deactivate-user/:id", (req, res) => {
  const userId = req.params.id;
  const sql = "UPDATE accounts SET is_active = 0 WHERE accounts_id = ?";
  db.query(sql, [userId], (err, result) => {
    if (err) return res.status(500).json({ error: "Failed to deactivate user" });
    if (result.affectedRows === 0)
      return res.status(404).json({ error: "User not found" });
    res.json({ status: "success", message: "User deactivated successfully" });
  });
});

// ♻️ Activate user
app.patch("/admin/activate-user/:id", (req, res) => {
  const userId = req.params.id;
  const sql = "UPDATE accounts SET is_active = 1 WHERE accounts_id = ?";
  db.query(sql, [userId], (err, result) => {
    if (err) return res.status(500).json({ error: "Failed to activate user" });
    if (result.affectedRows === 0)
      return res.status(404).json({ error: "User not found" });
    res.json({ status: "success", message: "User activated successfully" });
  });
});

// ⚠️ Permanently delete a user (and their related activities)
app.delete("/admin/delete-user/:id", (req, res) => {
  const { id } = req.params;

  // Delete activities first to avoid foreign key constraint
  const deleteActivities = "DELETE FROM activities WHERE accounts_id = ?";
  db.query(deleteActivities, [id], (err) => {
    if (err) {
      console.error("Error deleting activities:", err);
      return res.status(500).json({ status: "error", error: err.sqlMessage });
    }

    // Then delete user
    const deleteUser = "DELETE FROM accounts WHERE accounts_id = ?";
    db.query(deleteUser, [id], (err2, result) => {
      if (err2) {
        console.error("Error deleting user:", err2);
        return res.status(500).json({ status: "error", error: err2.sqlMessage });
      }

      res.json({ status: "success", message: "User and related activities deleted successfully" });
    });
  });
});



// ✅ Fetch all reports for a specific user
app.get("/reports/:accounts_id", (req, res) => {
  const { accounts_id } = req.params;

  const sql = `
    SELECT report_id, category, other_category, location, description, status, created_at, updated_at
    FROM incident_reports
    WHERE accounts_id = ?
    ORDER BY created_at DESC
  `;

  db.query(sql, [accounts_id], (err, result) => {
    if (err) {
      console.error("❌ Database error:", err);
      return res.status(500).json({ status: "error", error: err });
    }

    res.json({ status: "success", reports: result });
  });
});

// =========================
// 📍 Activities records
// =========================
// ✅ FETCH USER ACTIVITIES
app.get("/activities/:accounts_id", (req, res) => {
  const { accounts_id } = req.params;

  const sql = `
    SELECT activities_id, accounts_id, action, module, details, datetime
    FROM activities
    WHERE accounts_id = ?
    ORDER BY datetime DESC
  `;

  db.query(sql, [accounts_id], (err, result) => {
    if (err) {
      console.error("❌ Error fetching activities:", err);
      return res.status(500).json({ status: "error", error: err.sqlMessage });
    }
    res.json({ status: "success", activities: result });
  });
});

// ✅ UPDATE USER ACCOUNT (username, password, profile image)
app.put("/users/:id", upload.single("profile_image"), async (req, res) => {
  const { id } = req.params;
  const { username, password } = req.body;

  let profileImage = null;
  if (req.file) {
    profileImage = `/uploads/${req.file.filename}`;
  }

  try {
    // ✅ Fetch current user info
    db.query("SELECT * FROM accounts WHERE accounts_id = ?", [id], async (err, result) => {
      if (err || result.length === 0) {
        return res.status(404).json({ status: "error", message: "User not found" });
      }

      const currentUser = result[0];
      const updatedPassword = password
        ? await bcrypt.hash(password, 10)
        : currentUser.password;

      const sql = `
        UPDATE accounts 
        SET username = ?, password = ?, profile_image = ? 
        WHERE accounts_id = ?
      `;

      db.query(
        sql,
        [username, updatedPassword, profileImage || currentUser.profile_image, id],
        (updateErr) => {
          if (updateErr) {
            console.error("❌ Error updating account:", updateErr);
            return res.status(500).json({ status: "error", message: updateErr.sqlMessage });
          }

          console.log(`✅ User ${id} updated successfully`);
          res.json({
            status: "success",
            message: "Account updated successfully!",
            profile_image: profileImage || currentUser.profile_image,
          });
        }
      );
    });
  } catch (err) {
    console.error("❌ Unexpected error:", err);
    res.status(500).json({ status: "error", message: err.message });
  }
});


//GRAPH 
app.get("/incident_reports/statistics", (req, res) => {
  const range = req.query.range || "day";

  const now = new Date();
  let labels = [];
  let sql = "";
  let categoriesSet = new Set();

  const pad = (n) => n.toString().padStart(2,"0");

  // Generate labels based on range
  if (range === "day") {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      labels.push(`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`);
    }
    sql = `
      SELECT DATE_FORMAT(created_at,'%Y-%m-%d') as label, category, COUNT(*) as total
      FROM incident_reports
      GROUP BY DATE(created_at), category
      ORDER BY DATE(created_at)
    `;
  } else if (range === "week") {
    for (let i = 7; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i*7);
      const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
      tmp.setUTCDate(tmp.getUTCDate() + 4 - (tmp.getUTCDay()||7));
      const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(),0,1));
      const weekNo = Math.floor(((tmp - yearStart)/86400000 + 1)/7)+1;
      labels.push(`${tmp.getUTCFullYear()}-W${pad(weekNo)}`);
    }
    sql = `
      SELECT YEARWEEK(created_at,1) as yw, category, COUNT(*) as total
      FROM incident_reports
      GROUP BY YEARWEEK(created_at,1), category
      ORDER BY YEARWEEK(created_at,1)
    `;
  } else if (range === "month") {
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth()-i,1);
      labels.push(`${d.getFullYear()}-${pad(d.getMonth()+1)}`);
    }
    sql = `
      SELECT DATE_FORMAT(created_at,'%Y-%m') as label, category, COUNT(*) as total
      FROM incident_reports
      GROUP BY DATE_FORMAT(created_at,'%Y-%m'), category
      ORDER BY DATE_FORMAT(created_at,'%Y-%m')
    `;
  } else if (range === "year") {
    for (let i = 2; i >= 0; i--) {
      labels.push(`${now.getFullYear()-i}`);
    }
    sql = `
      SELECT YEAR(created_at) as label, category, COUNT(*) as total
      FROM incident_reports
      GROUP BY YEAR(created_at), category
      ORDER BY YEAR(created_at)
    `;
  } else return res.status(400).json({ status:"error", message:"Invalid range" });

  db.query(sql, (err, rows) => {
    if (err) return res.status(500).json({ status:"error", message: err.sqlMessage });

    // Build map { label: {category: total} }
    const map = {};
    rows.forEach(r => {
      let label = r.label;
      if (range === "week") {
        const yw = r.yw;
        const year = Math.floor(yw/100);
        const week = yw%100;
        label = `${year}-W${pad(week)}`;
      }
      if (!map[label]) map[label] = {};
      map[label][r.category] = r.total;
      categoriesSet.add(r.category);
    });

    // Ensure every label has all categories, fill missing with 0
    const categories = Array.from(categoriesSet).sort();
    const data = labels.map(lbl => {
      const obj = { time_label: lbl };
      categories.forEach(cat => {
        obj[cat] = (map[lbl] && map[lbl][cat]) ? map[lbl][cat] : 0;
      });
      return obj;
    });

    res.json({ status:"success", data, categories });
  });
});



// ✅ START SERVER
app.listen(8081, () => console.log("🚀 Server running on http://localhost:8081"));
