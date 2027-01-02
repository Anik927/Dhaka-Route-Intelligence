require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

// 1. List all test reports
app.get("/test-reports", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, cause,
              ST_Y(location::geometry) AS lat,
              ST_X(location::geometry) AS lng
       FROM test_reports
       ORDER BY id`,
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// 2. Find reports near a point: /test-reports/near?lat=23.793&lng=90.383&meters=200
app.get("/test-reports/near", async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const meters = Number(req.query.meters);
  if ([lat, lng, meters].some(Number.isNaN)) {
    return res
      .status(400)
      .json({ error: "lat, lng and meters must be numbers" });
  }
  try {
    const result = await pool.query(
      `SELECT id, cause,
              ST_Y(location::geometry) AS lat,
              ST_X(location::geometry) AS lng,
              ST_Distance(location, ST_MakePoint($1, $2)::geography) AS meters
       FROM test_reports
       WHERE ST_DWithin(location, ST_MakePoint($1, $2)::geography, $3)
       ORDER BY meters`,
      [lng, lat, meters],
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// 3. Add a new test report
app.post("/test-reports", async (req, res) => {
  const { cause, lat, lng } = req.body;
  if (!cause || Number.isNaN(Number(lat)) || Number.isNaN(Number(lng))) {
    return res.status(400).json({ error: "cause, lat and lng are required" });
  }
  try {
    const result = await pool.query(
      `INSERT INTO test_reports (cause, location)
       VALUES ($1, ST_MakePoint($2, $3)::geography)
       RETURNING id`,
      [cause, Number(lng), Number(lat)],
    );
    res.status(201).json({ id: result.rows[0].id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.get("/health", (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Test backend running on port ${PORT}`));
