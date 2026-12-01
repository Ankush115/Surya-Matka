
const STORAGE_KEY = "suryamatka_markets";

export const defaultMarkets = [
  { name: "KALYAN", time: "04:30 PM", result: "245-18-890" },
  { name: "MAIN BAZAR", time: "06:30 PM", result: "130-42-578" },
  { name: "MILAN DAY", time: "03:15 PM", result: "356-47-124" },
  { name: "RAJDHANI", time: "08:30 PM", result: "120-35-670" },
  { name: "KALYAN NIGHT", time: "09:30 PM", result: "Not published" },
  { name: "MILAN NIGHT", time: "10:00 PM", result: "Not published" },
];

export function loadMarkets() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (error) {
    console.error("Could not load saved markets:", error);
  }

  return defaultMarkets.map((market) => ({ ...market }));
}

export function saveMarkets(markets) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(markets));
}
