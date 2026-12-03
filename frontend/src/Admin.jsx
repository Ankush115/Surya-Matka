
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Pencil,
  Plus,
  Trash2,
  X,
  LayoutDashboard,
  Store,
  CheckCircle2,
  Clock3,
  CalendarDays,
} from "lucide-react";
import {
  loadMarkets,
  saveMarkets,
  fetchMarketsFromApi,
  createMarketApi,
  updateMarketApi,
  deleteMarketApi,
} from "./marketData";
import { loadResultHistory, saveResultHistory } from "./resultHistory";
import {
  loadAndMigrateHistory,
  fetchHistoryFromApi,
  saveHistoryToApi,
  deleteHistoryFromApi,
} from "./historyApi";
import "./App.css";

const emptyForm = {
  name: "",
  time: "",
  result: "Not published",
};

function getTodayDate() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Export historical results to CSV
function exportHistoryToCSV(records) {
  if (!records || records.length === 0) {
    alert("No historical results available to export.");
    return;
  }

  const headers = ["Date", "Market Name", "Result"];

  const escapeCSV = (value) => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  const rows = records.map((record) => [
    record.date,
    record.marketName,
    record.result,
  ]);

  const csvContent = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) => row.map(escapeCSV).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "surya-matka-history.csv";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

function Admin() {
  const [markets, setMarkets] = useState(loadMarkets);
  const [form, setForm] = useState(emptyForm);
  const [editingName, setEditingName] = useState(null);
  const [message, setMessage] = useState("");
  const [apiStatus, setApiStatus] = useState("connecting");
  const [isSavingMarket, setIsSavingMarket] = useState(false);

  // Load markets from the Express API. If the API is empty on the first
  // connection, seed it with the markets already saved in this browser.
  useEffect(() => {
    let cancelled = false;

    async function initialiseMarkets() {
      try {
        let apiMarkets = await fetchMarketsFromApi();

        if (apiMarkets.length === 0) {
          const browserMarkets = loadMarkets();
          const seededMarkets = [];

          for (const market of browserMarkets) {
            const createdMarket = await createMarketApi(market);
            seededMarkets.push(createdMarket);
          }

          apiMarkets = seededMarkets;
        }

        if (cancelled) return;

        saveMarkets(apiMarkets);
        setMarkets(apiMarkets);
        setApiStatus("connected");
        window.dispatchEvent(new Event("markets-updated"));
      } catch (error) {
        if (cancelled) return;
        setApiStatus("offline");
        setMessage(
          `Could not connect to the API. Start the server and refresh. ${error.message}`,
        );
      }
    }

    initialiseMarkets();

    return () => {
      cancelled = true;
    };
  }, []);

  const [historyRecords, setHistoryRecords] = useState(loadResultHistory);

  // Load historical results from the Express API and migrate old browser data
  // if the server does not contain any historical records yet.
  useEffect(() => {
    let cancelled = false;

    async function initialiseHistory() {
      try {
        const records = await loadAndMigrateHistory();
        if (cancelled) return;

        saveResultHistory(records);
        setHistoryRecords(records);
        setHistoryMessage("");
        window.dispatchEvent(new Event("history-updated"));
      } catch (error) {
        if (cancelled) return;
        setHistoryMessage(
          `Could not load historical results from the server: ${error.message}`,
        );
      }
    }

    initialiseHistory();

    return () => {
      cancelled = true;
    };
  }, []);

  const [historyForm, setHistoryForm] = useState({
    marketName: "",
    date: getTodayDate(),
    result: "",
  });

  const [historyMessage, setHistoryMessage] = useState("");
  const [historyDateFilter, setHistoryDateFilter] = useState("");
  const [historyMarketFilter, setHistoryMarketFilter] = useState("");
  const [historySearch, setHistorySearch] = useState("");

  // Cache API results locally for the homepage and other components.
  function persist(nextMarkets) {
    saveMarkets(nextMarkets);
    setMarkets(nextMarkets);
    window.dispatchEvent(new Event("markets-updated"));
  }

  // Add a market or update the selected market through the Express API.
  async function handleSubmit(event) {
    event.preventDefault();

    const name = form.name.trim().toUpperCase();
    const time = form.time.trim();
    const result = form.result.trim() || "Not published";

    if (!name || !time) {
      setMessage("Please enter a market name and timing.");
      return;
    }

    if (apiStatus !== "connected") {
      setMessage("The API is not connected. Start the server and refresh this page.");
      return;
    }

    const duplicate = markets.some(
      (market) =>
        market.name.toLowerCase() === name.toLowerCase() &&
        market.name !== editingName,
    );

    if (duplicate) {
      setMessage("A market with this name already exists.");
      return;
    }

    setIsSavingMarket(true);
    setMessage("");

    try {
      let savedMarket;
      let nextMarkets;

      if (editingName !== null) {
        const existingMarket = markets.find(
          (market) => market.name === editingName,
        );

        if (!existingMarket?.id) {
          throw new Error("This market has no API ID. Refresh the page and try again.");
        }

        savedMarket = await updateMarketApi(existingMarket.id, {
          name,
          time,
          result,
        });

        nextMarkets = markets.map((market) =>
          market.id === existingMarket.id ? savedMarket : market,
        );
      } else {
        savedMarket = await createMarketApi({ name, time, result });
        nextMarkets = [...markets, savedMarket];
      }

      persist(nextMarkets);
      setForm(emptyForm);
      setEditingName(null);
      setMessage(
        editingName !== null
          ? "Market updated successfully on the server."
          : "Market added successfully to the server.",
      );
    } catch (error) {
      setMessage(`Could not save market: ${error.message}`);
    } finally {
      setIsSavingMarket(false);
    }
  }

  // Start editing a market
  function startEdit(market) {
    setForm({
      name: market.name,
      time: market.time,
      result: market.result || "Not published",
    });

    setEditingName(market.name);
    setMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Cancel market editing
  function cancelEdit() {
    setForm(emptyForm);
    setEditingName(null);
    setMessage("");
  }

  // Delete a market through the Express API.
  async function deleteMarket(name) {
    const confirmed = window.confirm(
      `Delete ${name} from your market list?`,
    );

    if (!confirmed) return;

    if (apiStatus !== "connected") {
      setMessage("The API is not connected. Start the server and refresh this page.");
      return;
    }

    const marketToDelete = markets.find((market) => market.name === name);

    if (!marketToDelete?.id) {
      setMessage("This market has no API ID. Refresh the page and try again.");
      return;
    }

    try {
      await deleteMarketApi(marketToDelete.id);
      persist(markets.filter((market) => market.id !== marketToDelete.id));

      if (editingName === name) {
        cancelEdit();
      }

      setMessage("Market deleted from the server.");
    } catch (error) {
      setMessage(`Could not delete market: ${error.message}`);
    }
  }

  // Delete a historical result from the Express API.
  async function deleteHistoryRecord(id) {
    const confirmed = window.confirm("Delete this historical result?");
    if (!confirmed) return;

    try {
      await deleteHistoryFromApi(id);
      const nextRecords = await fetchHistoryFromApi();

      saveResultHistory(nextRecords);
      setHistoryRecords(nextRecords);
      window.dispatchEvent(new Event("history-updated"));
      setHistoryMessage("Historical result deleted successfully.");
    } catch (error) {
      setHistoryMessage(
        `Could not delete the historical result: ${error.message}`,
      );
    }
  }

  // Add or update a historical result through the Express API.
  async function handleHistorySubmit(event) {
    event.preventDefault();

    const market = markets.find(
      (item) => item.name === historyForm.marketName,
    );

    if (!market) {
      setHistoryMessage("Please select a valid market.");
      return;
    }

    const result = historyForm.result.trim();
    const date = historyForm.date;

    if (!date || !result) {
      setHistoryMessage("Please select a date and enter a result.");
      return;
    }

    if (result.toLowerCase() === "not published") {
      setHistoryMessage("Please enter an actual result.");
      return;
    }

    try {
      await saveHistoryToApi({
        marketName: market.name,
        date,
        result,
      });

      const nextRecords = await fetchHistoryFromApi();
      saveResultHistory(nextRecords);
      setHistoryRecords(nextRecords);
      window.dispatchEvent(new Event("history-updated"));

      setHistoryForm({
        marketName: market.name,
        date: getTodayDate(),
        result: "",
      });

      setHistoryMessage("Historical result saved successfully on the server.");
    } catch (error) {
      setHistoryMessage(
        `Could not save the historical result: ${error.message}`,
      );
    }
  }

  // Filter and sort historical results
  const filteredHistory = historyRecords
    .filter((record) =>
      historyDateFilter
        ? record.date === historyDateFilter
        : true,
    )
    .filter((record) =>
      historyMarketFilter
        ? record.marketName === historyMarketFilter
        : true,
    )
    .filter((record) => {
      const search = historySearch.trim().toLowerCase();

      if (!search) return true;

      return (
        (record.marketName || "")
          .toLowerCase()
          .includes(search) ||
        String(record.result ?? "")
          .toLowerCase()
          .includes(search) ||
        (record.date || "")
          .toLowerCase()
          .includes(search)
      );
    })
    .sort((a, b) =>
      (b.date || "").localeCompare(a.date || ""),
    );

  // Dashboard statistics
  const today = getTodayDate();

  const todayHistoryCount = historyRecords.filter(
    (record) => record.date === today,
  ).length;

  const historicalResultsCount = historyRecords.length;

  const latestHistoryRecord = [...historyRecords].sort(
    (a, b) => (b.date || "").localeCompare(a.date || ""),
  )[0];

  return (
    <div className="app admin-page">
      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="/">
            <span className="brand-mark">S</span>
            <span>
              SURYA<span className="brand-dark">MATKA</span>
              <small>ADMIN PANEL</small>
            </span>
          </a>

          <Link className="admin-home-link" to="/">
            <ArrowLeft size={16} />
            View Website
          </Link>
        </div>
      </header>

      <main className="container admin-content">
        <div className="admin-title">
          <div className="admin-title-icon">
            <LayoutDashboard size={25} />
          </div>

          <div>
            <span className="section-tag">
              WEBSITE MANAGEMENT
            </span>
            <h1>Admin Dashboard</h1>
            <p>
              Manage your market names, schedules, and demo results.
            </p>
          </div>
        </div>

        {/* Dashboard statistics */}
        <div className="admin-summary">
          <div className="admin-stat">
            <div className="admin-stat-top">
              <span>Total Markets</span>
              <span className="admin-stat-icon">
                <Store size={20} />
              </span>
            </div>
            <strong>{markets.length}</strong>
            <small>Markets in your list</small>
          </div>

          <div className="admin-stat">
            <div className="admin-stat-top">
              <span>Results Published</span>
              <span className="admin-stat-icon published-icon">
                <CheckCircle2 size={20} />
              </span>
            </div>

            <strong>
              {
                markets.filter(
                  (market) =>
                    market.result?.trim() &&
                    market.result.trim().toLowerCase() !==
                      "not published",
                ).length
              }
            </strong>

            <small>Results entered</small>
          </div>

          <div className="admin-stat">
            <div className="admin-stat-top">
              <span>Results Pending</span>
              <span className="admin-stat-icon pending-icon">
                <Clock3 size={20} />
              </span>
            </div>

            <strong>
              {
                markets.filter(
                  (market) =>
                    !market.result?.trim() ||
                    market.result.trim().toLowerCase() ===
                      "not published",
                ).length
              }
            </strong>

            <small>Awaiting result entry</small>
          </div>

          <div className="admin-stat">
            <div className="admin-stat-top">
              <span>Data Storage</span>
              <span className="admin-stat-icon storage-icon">
                <LayoutDashboard size={20} />
              </span>
            </div>

            <strong className="storage-label">API</strong>
            <small>{apiStatus === "connected" ? "Connected to server" : apiStatus === "connecting" ? "Connecting..." : "Server unavailable"}</small>
          </div>

          <div className="admin-stat">
            <div className="admin-stat-top">
              <span>Historical Results</span>
              <span className="admin-stat-icon published-icon">
                <CalendarDays size={20} />
              </span>
            </div>

            <strong>{historicalResultsCount}</strong>
            <small>Total saved historical records</small>
          </div>

          <div className="admin-stat">
            <div className="admin-stat-top">
              <span>Today's Results</span>
              <span className="admin-stat-icon pending-icon">
                <CheckCircle2 size={20} />
              </span>
            </div>

            <strong>{todayHistoryCount}</strong>
            <small>Historical records for today</small>
          </div>
        </div>

        {/* Latest result activity */}
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Latest Result Activity</h2>
              <p>
                Most recent historical result saved in your browser.
              </p>
            </div>

            <Clock3 size={23} />
          </div>

          {latestHistoryRecord ? (
            <div className="admin-latest-activity">
              <div>
                <strong>
                  {latestHistoryRecord.marketName}
                </strong>
                <p>Date: {latestHistoryRecord.date}</p>
              </div>

              <span className="table-result">
                {latestHistoryRecord.result}
              </span>
            </div>
          ) : (
            <div className="admin-empty">
              No historical results have been saved yet.
            </div>
          )}
        </section>

        {/* Add or edit market */}
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>
                {editingName !== null
                  ? "Edit Market"
                  : "Add New Market"}
              </h2>
              <p>Enter the information below.</p>
            </div>

            {editingName !== null && (
              <button
                type="button"
                className="admin-icon-button"
                onClick={cancelEdit}
                aria-label="Cancel editing"
              >
                <X size={19} />
              </button>
            )}
          </div>

          <form className="admin-form" onSubmit={handleSubmit}>
            <label>
              Market name
              <input
                value={form.name}
                onChange={(event) =>
                  setForm({
                    ...form,
                    name: event.target.value,
                  })
                }
                placeholder="e.g. KALYAN"
                maxLength={60}
                required
              />
            </label>

            <label>
              Market timing
              <input
                value={form.time}
                onChange={(event) =>
                  setForm({
                    ...form,
                    time: event.target.value,
                  })
                }
                placeholder="e.g. 04:30 PM"
                maxLength={30}
                required
              />
            </label>

            <label className="admin-full-width">
              Demo result
              <input
                value={form.result}
                onChange={(event) =>
                  setForm({
                    ...form,
                    result: event.target.value,
                  })
                }
                placeholder="Not published"
                maxLength={60}
              />
            </label>

            <div className="admin-form-actions admin-full-width">
              <button
                type="submit"
                className="primary-button admin-submit"
                disabled={isSavingMarket || apiStatus !== "connected"}
              >
                <Plus size={17} />
                {isSavingMarket
                  ? "Saving..."
                  : editingName !== null
                    ? "Save Changes"
                    : "Add Market"}
              </button>

              {editingName !== null && (
                <button
                  type="button"
                  className="back-button"
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>

            {message && (
              <p
                className="admin-message admin-full-width"
                role="status"
              >
                {message}
              </p>
            )}
          </form>
        </section>

        {/* Add historical result */}
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Historical Results</h2>
              <p>
                Save a market result for a specific date.
              </p>
            </div>

            <CalendarDays size={23} />
          </div>

          <form
            className="admin-form"
            onSubmit={handleHistorySubmit}
          >
            <label>
              Market name
              <select
                value={historyForm.marketName}
                onChange={(event) => {
                  setHistoryForm({
                    ...historyForm,
                    marketName: event.target.value,
                  });
                  setHistoryMessage("");
                }}
                required
              >
                <option value="">Select a market</option>

                {markets.map((market) => (
                  <option
                    key={market.id || market.name}
                    value={market.name}
                  >
                    {market.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Result date
              <input
                type="date"
                value={historyForm.date}
                onChange={(event) => {
                  setHistoryForm({
                    ...historyForm,
                    date: event.target.value,
                  });
                  setHistoryMessage("");
                }}
                required
              />
            </label>

            <label className="admin-full-width">
              Historical result
              <input
                value={historyForm.result}
                onChange={(event) => {
                  setHistoryForm({
                    ...historyForm,
                    result: event.target.value,
                  });
                  setHistoryMessage("");
                }}
                placeholder="Enter the result"
                maxLength={60}
                required
              />
            </label>

            <div className="admin-form-actions admin-full-width">
              <button
                type="submit"
                className="primary-button admin-submit"
                disabled={markets.length === 0}
              >
                <CalendarDays size={17} />
                Save Historical Result
              </button>
            </div>

            {historyMessage && (
              <p
                className="admin-message admin-full-width"
                role="status"
              >
                {historyMessage}
              </p>
            )}
          </form>
        </section>

        {/* Historical results table, filters, and CSV export */}
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Result History</h2>
              <p>
                Review previously saved results by date and market.
              </p>
            </div>

            <span className="admin-count">
              {filteredHistory.length} records
            </span>
          </div>

          <div className="admin-form history-filters">
            <label>
              Search results
              <input
                type="search"
                value={historySearch}
                onChange={(event) =>
                  setHistorySearch(event.target.value)
                }
                placeholder="Search market, result, or date..."
              />
            </label>

            <label>
              Filter by date
              <input
                type="date"
                value={historyDateFilter}
                onChange={(event) =>
                  setHistoryDateFilter(event.target.value)
                }
              />
            </label>

            <label>
              Filter by market
              <select
                value={historyMarketFilter}
                onChange={(event) =>
                  setHistoryMarketFilter(event.target.value)
                }
              >
                <option value="">All markets</option>

                {markets.map((market) => (
                  <option
                    key={market.id || market.name}
                    value={market.name}
                  >
                    {market.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="admin-filter-actions">
              <button
                type="button"
                className="back-button"
                onClick={() => {
                  setHistorySearch("");
                  setHistoryDateFilter("");
                  setHistoryMarketFilter("");
                }}
              >
                Reset Filters
              </button>

              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={() =>
                  exportHistoryToCSV(filteredHistory)
                }
              >
                Export CSV
              </button>
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="admin-empty">
              No historical results match your filters.
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="results-table admin-table">
                <thead>
                  <tr>
                    <th>Market</th>
                    <th>Date</th>
                    <th>Result</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredHistory.map((record) => (
                    <tr key={record.id}>
                      <td data-label="Market">
                        <strong>{record.marketName}</strong>
                      </td>

                      <td data-label="Date">{record.date}</td>

                      <td
                        data-label="Result"
                        className="table-result"
                      >
                        {record.result}
                      </td>

                      <td data-label="Action">
                        <button
                          type="button"
                          className="admin-icon-button delete-action"
                          onClick={() =>
                            deleteHistoryRecord(record.id)
                          }
                          aria-label={`Delete result for ${record.marketName} on ${record.date}`}
                          title="Delete historical result"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Manage markets */}
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Manage Markets</h2>
              <p>Review, edit, or delete a market.</p>
            </div>

            <span className="admin-count">
              {markets.length} total
            </span>
          </div>

          {markets.length === 0 ? (
            <div className="admin-empty">
              No markets yet. Use the form above to add one.
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="results-table admin-table">
                <thead>
                  <tr>
                    <th>Market</th>
                    <th>Timing</th>
                    <th>Demo result</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {markets.map((market) => (
                    <tr key={market.id || market.name}>
                      <td data-label="Market">
                        <strong>{market.name}</strong>
                      </td>

                      <td data-label="Timing">
                        {market.time}
                      </td>

                      <td
                        data-label="Demo Result"
                        className="table-result"
                      >
                        {market.result || "Not published"}
                      </td>

                      <td data-label="Actions">
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-icon-button edit-action"
                            onClick={() => startEdit(market)}
                            aria-label={`Edit ${market.name}`}
                            title="Edit market"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            className="admin-icon-button delete-action"
                            onClick={() =>
                              deleteMarket(market.name)
                            }
                            aria-label={`Delete ${market.name}`}
                            title="Delete market"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="admin-disclaimer">
          Market changes are saved through the Express API to the server's JSON file.
          Historical results are still stored in this browser. This demo panel does not include authentication.
        </p>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <a className="footer-brand" href="/">
            SURYA MATKA
          </a>

          <p>Admin Dashboard</p>
        </div>
      </footer>
    </div>
  );
}

export default Admin;
