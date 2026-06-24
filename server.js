const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());

// Serve static assets from public/
app.use(express.static(path.join(__dirname, 'public')));

const DATA_FILE_PATH = path.join(__dirname, 'data.json');

// Realistic seed data for Nike Data Science tracking
const SEED_DATA = {
  projects: [
    {
      id: "ds-run",
      code: "DS-RUN",
      name: "Nike Running Churn Model",
      tasks: [
        {
          id: "task-ds-run-1",
          title: "Extract 2025/2026 Run Club user activity datasets from Snowflake",
          status: "done",
          updatedAt: "2026-06-23T22:00:00.000Z"
        },
        {
          id: "task-ds-run-2",
          title: "Tune XGBoost hyperparameters for running cohort retention",
          status: "in_progress",
          updatedAt: "2026-06-23T22:10:00.000Z"
        },
        {
          id: "task-ds-run-3",
          title: "Resolve missing heart-rate feature anomalies in workout tables",
          status: "blocked",
          blockedReason: "Awaiting database refresh from data platform team",
          updatedAt: "2026-06-23T22:20:00.000Z"
        },
        {
          id: "task-ds-run-4",
          title: "Build dashboard in Streamlit for VP alignment",
          status: "todo",
          updatedAt: "2026-06-23T22:25:00.000Z"
        }
      ]
    },
    {
      id: "jordan-rec",
      code: "JORDAN-REC",
      name: "Jordan CTR Recommendation Engine",
      tasks: [
        {
          id: "task-jordan-rec-1",
          title: "Perform exploratory analysis on Jordan sneaker release CTRs",
          status: "done",
          updatedAt: "2026-06-23T20:00:00.000Z"
        },
        {
          id: "task-jordan-rec-2",
          title: "Implement collaborative filtering baseline in PyTorch",
          status: "in_progress",
          updatedAt: "2026-06-23T21:00:00.000Z"
        },
        {
          id: "task-jordan-rec-3",
          title: "Incorporate user sneaker-size preferences into ranking weights",
          status: "todo",
          updatedAt: "2026-06-23T21:30:00.000Z"
        }
      ]
    },
    {
      id: "athlete-bio",
      code: "ATHLETE-BIO",
      name: "Athlete Biometrics Analytics Pipeline",
      tasks: [
        {
          id: "task-athlete-bio-1",
          title: "Map sensor metrics from Apple Watch workout API schemas",
          status: "done",
          updatedAt: "2026-06-23T18:00:00.000Z"
        },
        {
          id: "task-athlete-bio-2",
          title: "Design low-pass filter algorithm for accelerometer noise reduction",
          status: "todo",
          updatedAt: "2026-06-23T19:00:00.000Z"
        }
      ]
    }
  ],
  todayOrder: [
    "task-ds-run-2",
    "task-jordan-rec-2"
  ]
};

// Helper function to read/initialize data
function getProjectData() {
  if (!fs.existsSync(DATA_FILE_PATH)) {
    fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(SEED_DATA, null, 2), 'utf-8');
    return SEED_DATA;
  }
  try {
    const rawData = fs.readFileSync(DATA_FILE_PATH, 'utf-8');
    const parsed = JSON.parse(rawData);
    if (!parsed.todayOrder) parsed.todayOrder = [];
    return parsed;
  } catch (error) {
    console.error("Error reading data.json, returning seed data fallback:", error);
    return SEED_DATA;
  }
}

// GET /api/data
app.get('/api/data', (req, res) => {
  res.json(getProjectData());
});

// POST /api/data
app.post('/api/data', (req, res) => {
  try {
    const updatedData = req.body;
    if (!updatedData || !Array.isArray(updatedData.projects)) {
      return res.status(400).json({ error: "Invalid data format. Must have 'projects' array." });
    }
    if (!Array.isArray(updatedData.todayOrder)) {
      updatedData.todayOrder = [];
    }
    fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(updatedData, null, 2), 'utf-8');
    res.json({ success: true });
  } catch (error) {
    console.error("Error writing data.json:", error);
    res.status(500).json({ error: "Failed to write data." });
  }
});

// Start server on first available port starting at 3000
let port = 3000;
function startServer() {
  const server = app.listen(port, () => {
    console.log(`\n======================================================`);
    console.log(`  Tuesday Project Tracker running at http://localhost:${port}`);
    console.log(`  Data storage: ${DATA_FILE_PATH}`);
    console.log(`======================================================\n`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`Port ${port} in use, trying next port...`);
      port++;
      startServer();
    } else {
      console.error("Server error:", err);
    }
  });
}

startServer();
