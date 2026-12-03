
import { loadResultHistory } from "./resultHistory";

const API_BASE_URL = "http://localhost:5000/api/history";

async function handleResponse(response) {
  let payload;

  try {
    payload = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok || payload.success === false) {
    throw new Error(
      payload.message || `Request failed: ${response.status}`
    );
  }

  return payload;
}

// Fetch historical results from the Express server.
export async function fetchHistoryFromApi() {
  const response = await fetch(API_BASE_URL);
  const payload = await handleResponse(response);

  return Array.isArray(payload.data) ? payload.data : [];
}

// Save a historical result to the server.
export async function saveHistoryToApi(record) {
  const response = await fetch(API_BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      marketName: record.marketName,
      date: record.date,
      result: record.result,
    }),
  });

  const payload = await handleResponse(response);
  return payload.data;
}

// Delete a historical result from the server.
export async function deleteHistoryFromApi(id) {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    }
  );

  return handleResponse(response);
}

// Migrate existing browser records if the server is empty.
// Existing localStorage data is not cleared.
export async function loadAndMigrateHistory() {
  const serverRecords = await fetchHistoryFromApi();

  if (serverRecords.length > 0) {
    return serverRecords;
  }

  const localRecords = loadResultHistory();

  if (!Array.isArray(localRecords) || localRecords.length === 0) {
    return [];
  }

  for (const record of localRecords) {
    await saveHistoryToApi(record);
  }

  return fetchHistoryFromApi();
}
