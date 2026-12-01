
const HISTORY_STORAGE_KEY = "suryamatka_result_history";

export function loadResultHistory() {
  try {
    const saved = localStorage.getItem(HISTORY_STORAGE_KEY);

    if (saved !== null) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (error) {
    console.error("Could not load result history:", error);
  }

  return [];
}

export function saveResultHistory(records) {
  try {
    localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(records)
    );

    return true;
  } catch (error) {
    console.error("Could not save result history:", error);
    return false;
  }
}
