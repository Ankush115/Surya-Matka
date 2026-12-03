
const express = require("express");
const fs = require("fs");
const path = require("path");

const router = express.Router();

const DATA_DIR = path.join(__dirname, "..", "data");
const HISTORY_FILE = path.join(DATA_DIR, "history.json");

function readHistory() {
  try {
    if (!fs.existsSync(HISTORY_FILE)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(HISTORY_FILE, "[]", "utf8");
    }

    const content = fs.readFileSync(HISTORY_FILE, "utf8");
    const records = JSON.parse(content || "[]");

    return Array.isArray(records) ? records : [];
  } catch (error) {
    throw new Error("Could not read historical results.");
  }
}

function writeHistory(records) {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  fs.writeFileSync(
    HISTORY_FILE,
    JSON.stringify(records, null, 2),
    "utf8"
  );
}

// GET /api/history - return all historical results
router.get("/", (req, res) => {
  try {
    const records = readHistory();

    records.sort((a, b) =>
      String(b.date || "").localeCompare(String(a.date || ""))
    );

    return res.json({
      success: true,
      data: records,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// POST /api/history - add a record or update the same market/date
router.post("/", (req, res) => {
  try {
    const marketName =
      typeof req.body.marketName === "string"
        ? req.body.marketName.trim()
        : "";

    const date =
      typeof req.body.date === "string"
        ? req.body.date.trim()
        : "";

    const result =
      typeof req.body.result === "string"
        ? req.body.result.trim()
        : "";

    if (!marketName || !date || !result) {
      return res.status(400).json({
        success: false,
        message: "Market name, date, and result are required.",
      });
    }

    if (result.toLowerCase() === "not published") {
      return res.status(400).json({
        success: false,
        message: "Enter an actual result.",
      });
    }

    const records = readHistory();

    const existingIndex = records.findIndex(
      (record) =>
        record.marketName.toLowerCase() === marketName.toLowerCase() &&
        record.date === date
    );

    let savedRecord;

    if (existingIndex !== -1) {
      savedRecord = {
        ...records[existingIndex],
        marketName,
        date,
        result,
      };

      records[existingIndex] = savedRecord;
    } else {
      savedRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        marketName,
        date,
        result,
      };

      records.push(savedRecord);
    }

    writeHistory(records);

    return res.status(existingIndex !== -1 ? 200 : 201).json({
      success: true,
      message:
        existingIndex !== -1
          ? "Historical result updated successfully."
          : "Historical result saved successfully.",
      data: savedRecord,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// DELETE /api/history/:id - delete one historical result
router.delete("/:id", (req, res) => {
  try {
    const records = readHistory();

    const nextRecords = records.filter(
      (record) => String(record.id) !== req.params.id
    );

    if (nextRecords.length === records.length) {
      return res.status(404).json({
        success: false,
        message: "Historical result not found.",
      });
    }

    writeHistory(nextRecords);

    return res.json({
      success: true,
      message: "Historical result deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
