import express from "express";
import cors from "cors";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || "localhost",
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE || "attendance_system",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

app.get("/api/users", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM users ORDER BY registeredAt DESC");
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch users" });
  }
});

app.post("/api/users", async (req, res) => {
  const user = req.body;
  if (!user || !user.id) {
    return res.status(400).json({ message: "Invalid user payload" });
  }

  try {
    const [existing] = await pool.query("SELECT id FROM users WHERE id = ?", [user.id]);
    if (Array.isArray(existing) && existing.length > 0) {
      await pool.query(
        "UPDATE users SET name=?,email=?,department=?,faceData=?,faceDescriptor=?,registeredAt=?,frameCount=? WHERE id=?",
        [
          user.name,
          user.email,
          user.department,
          user.faceData,
          JSON.stringify(user.faceDescriptor),
          user.registeredAt,
          user.frameCount,
          user.id,
        ]
      );
      return res.json(user);
    }

    await pool.query(
      "INSERT INTO users (id,name,email,department,faceData,faceDescriptor,registeredAt,frameCount) VALUES (?,?,?,?,?,?,?,?)",
      [
        user.id,
        user.name,
        user.email,
        user.department,
        user.faceData,
        JSON.stringify(user.faceDescriptor),
        user.registeredAt,
        user.frameCount,
      ]
    );
    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to upsert user" });
  }
});

app.delete("/api/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM users WHERE id = ?", [id]);
    res.status(204).end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete user" });
  }
});

app.get("/api/attendance", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM attendance ORDER BY date DESC, time DESC");
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch attendance" });
  }
});

app.post("/api/attendance", async (req, res) => {
  const record = req.body;
  if (!record || !record.id) {
    return res.status(400).json({ message: "Invalid attendance payload" });
  }

  try {
    await pool.query(
      "INSERT INTO attendance (id,userId,userName,date,time,status,emotion,location,photo) VALUES (?,?,?,?,?,?,?,?,?)",
      [
        record.id,
        record.userId,
        record.userName,
        record.date,
        record.time,
        record.status,
        record.emotion,
        JSON.stringify(record.location),
        record.photo || null,
      ]
    );
    res.json(record);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to insert attendance" });
  }
});

app.delete("/api/attendance/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM attendance WHERE id = ?", [id]);
    res.status(204).end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete attendance" });
  }
});

const port = process.env.API_PORT || 3001;
app.listen(port, () => {
  console.log(`API server started on port ${port}`);
});
