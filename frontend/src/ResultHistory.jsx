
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

  const resultsPerPage = 10;

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedDate, selectedMarket]);

  // Refresh history when records are updated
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

  // Get unique market names
  const markets = [
    ...new Set(records.map((record) => record.marketName)),
  ].sort();

  // Filter records by date and market
  const filteredRecords = records
    .filter((record) =>
      selectedDate ? record.date === selectedDate : true
    )
    .filter((record) =>
      selectedMarket ? record.marketName === selectedMarket : true
    )
    .sort((a, b) => {
      const dateComparison = (b.date || "").localeCompare(a.date || "");

      if (dateComparison !== 0) {
        return dateComparison;
      }

      return (a.marketName || "").localeCompare(b.marketName || "");
    });

  // Calculate pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredRecords.length / resultsPerPage)
  );

  // Keep current page valid if records are deleted
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedRecords = filteredRecords.slice(
    (safeCurrentPage - 1) * resultsPerPage,
    safeCurrentPage * resultsPerPage
  );

  // Group the current page's records by date
  const groupedRecords = paginatedRecords.reduce((groups, record) => {
    const date = record.date || "Unknown date";

    if (!groups[date]) {
      groups[date] = [];
    }

    groups[date].push(record);

    return groups;
  }, {});

  // Reset all filters
  const resetFilters = () => {
    setSelectedDate("");
    setSelectedMarket("");
    setCurrentPage(1);
  };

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
        {/* Filters */}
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
            onClick={resetFilters}
          >
            <Search size={16} />
            Reset Filters
          </button>
        </div>

        {/* Results summary */}
        <div className="history-page-summary">
          Showing {paginatedRecords.length} of {filteredRecords.length}{" "}
          result{filteredRecords.length !== 1 ? "s" : ""}
        </div>

        {/* Results */}
        {filteredRecords.length === 0 ? (
          <div className="history-page-empty">
            <h3>No results found</h3>
            <p>
              Historical results will appear here after you add them through
              the admin dashboard.
            </p>
          </div>
        ) : (
          <>
            {Object.entries(groupedRecords).map(([date, dateRecords]) => (
              <div className="history-date-group" key={date}>
                <h3 className="history-date-heading">{date}</h3>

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
                      {dateRecords.map((record, index) => (
                        <tr
                          key={
                            record.id ??
                            `${record.marketName}-${record.date}-${index}`
                          }
                        >
                          <td data-label="Market">
                            <strong>{record.marketName}</strong>
                          </td>

                          <td data-label="Date">{record.date || "—"}</td>

                          <td data-label="Result" className="table-result">
                            {record.result}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}

            {/* Pagination */}
            {filteredRecords.length > resultsPerPage && (
              <div className="history-pagination">
                <button
                  type="button"
                  disabled={safeCurrentPage === 1}
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                >
                  Previous
                </button>

                <span>
                  Page {safeCurrentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  disabled={safeCurrentPage === totalPages}
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1)
                    )
                  }
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}

export default ResultHistory;
