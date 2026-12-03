
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

dotenv.config();

const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);

app.use(express.json());
app.use("/api/history", require("./routes/history"));

// JSON file storage (no MongoDB for now)
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "markets.json");

// Create the data folder and file if they do not exist.
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, "[]", "utf8");
}

// Read all markets from the JSON file.
function readMarkets() {
  const fileContent = fs.readFileSync(DATA_FILE, "utf8");
  const markets = JSON.parse(fileContent);

  if (!Array.isArray(markets)) {
    throw new Error("Market data must be a JSON array.");
  }

  return markets;
}

// Save markets to the JSON file.
function writeMarkets(markets) {
  fs.writeFileSync(
    DATA_FILE,
    JSON.stringify(markets, null, 2),
    "utf8"
  );
}

// Validate market details.
function validateMarket(market) {
  if (
    !market ||
    typeof market !== "object" ||
    Array.isArray(market)
  ) {
    return "Market details must be an object.";
  }

  if (typeof market.name !== "string" || !market.name.trim()) {
    return "Market name is required.";
  }

  if (market.name.trim().length > 60) {
    return "Market name cannot exceed 60 characters.";
  }

  if (
    typeof market.time !== "string" ||
    !/^(0?[1-9]|1[0-2]):[0-5]\d\s?(AM|PM)$/i.test(
      market.time.trim()
    )
  ) {
    return "Enter a valid time, such as 04:30 PM.";
  }

  if (
    typeof market.result !== "string" ||
    !market.result.trim()
  ) {
    return 'Market result is required. Use "Not published" if pending.';
  }

  if (market.result.trim().length > 100) {
    return "Market result cannot exceed 100 characters.";
  }

  return null;
}

// Check whether a market name already exists.
// An optional ID is excluded when checking updates.
function marketNameExists(markets, name, excludeId = null) {
  const normalizedName = name.trim().toLowerCase();

  return markets.some((market) => {
    const existingName = market.name || market.marketName || "";

    return (
      market.id !== excludeId &&
      typeof existingName === "string" &&
      existingName.trim().toLowerCase() === normalizedName
    );
  });
}

// Basic routes
app.get("/", (req, res) => {
  res.json({
    message: "SuryaMatka backend is running!",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
  });
});

// GET all markets
app.get("/api/markets", (req, res) => {
  try {
    const markets = readMarkets();

    res.json({
      success: true,
      count: markets.length,
      data: markets,
    });
  } catch (error) {
    console.error("Error reading markets:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not read markets.",
    });
  }
});

// GET one market by ID
app.get("/api/markets/:id", (req, res) => {
  try {
    const markets = readMarkets();

    const market = markets.find(
      (item) => item.id === req.params.id
    );

    if (!market) {
      return res.status(404).json({
        success: false,
        message: "Market not found.",
      });
    }

    res.json({
      success: true,
      data: market,
    });
  } catch (error) {
    console.error("Error finding market:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not find market.",
    });
  }
});

// POST: Create a new market
app.post("/api/markets", (req, res) => {
  try {
    const { name, time, result } = req.body || {};

    const newMarketData = {
      name,
      time,
      result,
    };

    const validationError = validateMarket(newMarketData);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const markets = readMarkets();

    if (marketNameExists(markets, name)) {
      return res.status(409).json({
        success: false,
        message: "A market with this name already exists.",
      });
    }

    const newMarket = {
      id: randomUUID(),
      name: name.trim(),
      time: time.trim().toUpperCase(),
      result: result.trim(),
    };

    markets.push(newMarket);
    writeMarkets(markets);

    res.status(201).json({
      success: true,
      message: "Market created successfully.",
      data: newMarket,
    });
  } catch (error) {
    console.error("Error creating market:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not create market.",
    });
  }
});

// PUT: Update an existing market
app.put("/api/markets/:id", (req, res) => {
  try {
    const updates = req.body;

    if (
      !updates ||
      typeof updates !== "object" ||
      Array.isArray(updates)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please send market updates as a JSON object.",
      });
    }

    const markets = readMarkets();

    const index = markets.findIndex(
      (market) => market.id === req.params.id
    );

    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: "Market not found.",
      });
    }

    // Only permit these market fields to be updated.
    const allowedFields = ["name", "time", "result"];

    const invalidFields = Object.keys(updates).filter(
      (field) => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Unsupported field(s): ${invalidFields.join(", ")}.`,
      });
    }

    const updatedMarket = {
      ...markets[index],
      ...updates,
      id: markets[index].id,
    };

    const validationError = validateMarket(updatedMarket);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    if (
      marketNameExists(
        markets,
        updatedMarket.name,
        markets[index].id
      )
    ) {
      return res.status(409).json({
        success: false,
        message: "A market with this name already exists.",
      });
    }

    updatedMarket.name = updatedMarket.name.trim();
    updatedMarket.time = updatedMarket.time.trim().toUpperCase();
    updatedMarket.result = updatedMarket.result.trim();

    markets[index] = updatedMarket;
    writeMarkets(markets);

    res.json({
      success: true,
      message: "Market updated successfully.",
      data: updatedMarket,
    });
  } catch (error) {
    console.error("Error updating market:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not update market.",
    });
  }
});

// DELETE a market
app.delete("/api/markets/:id", (req, res) => {
  try {
    const markets = readMarkets();

    const index = markets.findIndex(
      (market) => market.id === req.params.id
    );

    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: "Market not found.",
      });
    }

    const deletedMarket = markets[index];

    markets.splice(index, 1);
    writeMarkets(markets);

    res.json({
      success: true,
      message: "Market deleted successfully.",
      data: deletedMarket,
    });
  } catch (error) {
    console.error("Error deleting market:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not delete market.",
    });
  }
});

// Handle malformed JSON and unexpected errors.
app.use((error, req, res, next) => {
  if (
    error instanceof SyntaxError &&
    error.status === 400 &&
    "body" in error
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON in request body.",
    });
  }

  console.error("Unexpected server error:", error.message);

  res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
