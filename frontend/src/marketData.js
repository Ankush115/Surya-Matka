
const STORAGE_KEY = "suryamatka_markets";

const API_BASE_URL = "http://localhost:5000/api/markets";

export const defaultMarkets = [
  { name: "KALYAN", time: "04:30 PM", result: "245-18-890" },
  { name: "MAIN BAZAR", time: "06:30 PM", result: "130-42-578" },
  { name: "MILAN DAY", time: "03:15 PM", result: "356-47-124" },
  { name: "RAJDHANI", time: "08:30 PM", result: "120-35-670" },
  { name: "KALYAN NIGHT", time: "09:30 PM", result: "Not published" },
  { name: "MILAN NIGHT", time: "10:00 PM", result: "Not published" },
];

// =====================================
// EXISTING LOCALSTORAGE FUNCTIONS
// =====================================

export function loadMarkets() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved !== null) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (error) {
    console.error("Could not load saved markets:", error);
  }

  return defaultMarkets.map((market) => ({ ...market }));
}

export function saveMarkets(markets) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(markets));
}

// =====================================
// API HELPER FUNCTIONS
// These functions communicate with Express.
// They do not replace localStorage functions.
// =====================================

// Handle API responses consistently.
async function handleApiResponse(response) {
  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(
      result.message || `Request failed with status ${response.status}.`
    );
  }

  return result;
}

// GET: Fetch all markets from the backend.
export async function fetchMarketsFromApi() {
  const response = await fetch(API_BASE_URL);

  const result = await handleApiResponse(response);

  return result.data;
}

// GET: Fetch one market by its ID.
export async function fetchMarketById(id) {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(id)}`
  );

  const result = await handleApiResponse(response);

  return result.data;
}

// POST: Create a market in the backend.
export async function createMarketApi(market) {
  const response = await fetch(API_BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: market.name,
      time: market.time,
      result: market.result || "Not published",
    }),
  });

  const result = await handleApiResponse(response);

  return result.data;
}

// PUT: Update a market in the backend.
export async function updateMarketApi(id, market) {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: market.name,
        time: market.time,
        result: market.result || "Not published",
      }),
    }
  );

  const result = await handleApiResponse(response);

  return result.data;
}

// DELETE: Delete a market from the backend.
export async function deleteMarketApi(id) {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    }
  );

  return handleApiResponse(response);
}
