import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Search } from "lucide-react";
import { loadResultHistory } from "./resultHistory";
import "./App.css";

function ResultHistory() {
  const [records, setRecords] = useState(loadResultHistory);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedMarket, setSelectedMarket] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const recordsPerPage = 10;
  useEffect(() => {
    setCurrentPage(1);
    
  }, [selectedDate, selectedMarket]);
  useEffect(() => {
    const refreshHistory = () => {
      setRecords(loadResultHistory());
    };

    window.addEventListener("focus", refreshHistory);
    window.addEventListener("storage", refreshHistory);
    window.addEventListener("history-updated", refreshHistory);

    return () => {
      window.removeEventListener("focus", refreshHistory);
      window.removeEventListener("storage", refreshHistory);
      window.removeEventListener("history-updated", refreshHistory);
    };
  }, []);

  const markets = [
    ...new Set(records.map((record) => record.marketName)),
  ].sort();

  const filteredRecords = records
    .filter((record) => (selectedDate ? record.date === selectedDate : true))
    .filter((record) =>
      selectedMarket ? record.marketName === selectedMarket : true,
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRecords.length / resultsPerPage),
  );

  const paginatedRecords = filteredRecords.slice(
    (currentPage - 1) * resultsPerPage,
    currentPage * resultsPerPage,
  );

  const groupedRecords = paginatedRecords.reduce((groups, record) => {
    const date = record.date || "Unknown date";

    if (!groups[date]) {
      groups[date] = [];
    }

    groups[date].push(record);

    return groups;
  }, {});

  return (
    <main className="history-page">
      <div className="history-page-header">
        <Link to="/" className="history-back-link">
          <ArrowLeft size={18} />
          Back to Home
        </Link>

        <h1>Result History</h1>
        <p>Browse historical results by date and market.</p>
      </div>

      <section className="history-page-panel">
        <div className="history-page-filters">
          <label>
            Select Date
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
            />
          </label>

          <label>
            Select Market
            <select
              value={selectedMarket}
              onChange={(event) => setSelectedMarket(event.target.value)}
            >
              <option value="">All Markets</option>
              {markets.map((market) => (
                <option key={market} value={market}>
                  {market}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="history-reset-button"
            onClick={() => {
              setSelectedDate("");
              setSelectedMarket("");
            }}
          >
            <Search size={16} />
            Reset Filters
          </button>
        </div>

        <div className="history-page-summary">
          Showing {filteredRecords.length} result
          {filteredRecords.length !== 1 ? "s" : ""}
        </div>

        {filteredRecords.length === 0 ? (
          <div className="history-page-empty">
            <h3>No results found</h3>
            <p>
              Historical results will appear here after you add them through the
              admin dashboard.
            </p>
          </div>
        ) : (
          <div className="admin-table-wrapper">
            <table className="results-table admin-table">
              <thead>
                <tr>
                  <th>Market</th>
                  <th>Date</th>
                  <th>Result</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record.id}>
                    <td data-label="Market">
                      <strong>{record.marketName}</strong>
                    </td>
                    <td data-label="Date">{record.date}</td>
                    <td data-label="Result" className="table-result">
                      {record.result}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

export default ResultHistory;
