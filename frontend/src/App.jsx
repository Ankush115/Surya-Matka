import { useEffect, useState } from "react";
import {
  Menu,
  X,
  Search,
  Clock3,
  CalendarDays,
  ChevronRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { loadMarkets, fetchMarketsFromApi } from "./marketData";
import { loadResultHistory, saveResultHistory } from "./resultHistory";
import { loadAndMigrateHistory } from "./historyApi";
import "./App.css";

function getWeekday(dateValue) {
  if (!dateValue) return "—";
  const parsedDate = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(parsedDate.getTime())) return "—";
  return parsedDate.toLocaleDateString("en-IN", { weekday: "long" });
}

function getRecordKey(record) {
  return record.id || record._id || `${record.marketName}-${record.date}`;
}

function App() {
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  // const [selectedMarket, setSelectedMarket] = useState(null);
  const navigate = useNavigate();

  const [markets, setMarkets] = useState(loadMarkets);
  const [historyRecords, setHistoryRecords] = useState(loadResultHistory);
  const [dataMessage, setDataMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function refreshMarkets() {
      try {
        const apiMarkets = await fetchMarketsFromApi();
        if (!cancelled && Array.isArray(apiMarkets)) {
          setMarkets(apiMarkets);
          setDataMessage("");
        }
      } catch {
        if (!cancelled) {
          setMarkets(loadMarkets());
          setDataMessage("Showing saved browser data because the server is unavailable.");
        }
      }
    }

    async function refreshHistory() {
      try {
        const records = await loadAndMigrateHistory();
        if (!cancelled) {
          const safeRecords = Array.isArray(records) ? records : [];
          setHistoryRecords(safeRecords);
          saveResultHistory(safeRecords);
        }
      } catch {
        if (!cancelled) setHistoryRecords(loadResultHistory());
      }
    }

    const handleMarketsUpdated = () => { void refreshMarkets(); };
    const handleHistoryUpdated = () => { void refreshHistory(); };

    void refreshMarkets();
    void refreshHistory();
    window.addEventListener("focus", handleMarketsUpdated);
    window.addEventListener("focus", handleHistoryUpdated);
    window.addEventListener("markets-updated", handleMarketsUpdated);
    window.addEventListener("history-updated", handleHistoryUpdated);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", handleMarketsUpdated);
      window.removeEventListener("focus", handleHistoryUpdated);
      window.removeEventListener("markets-updated", handleMarketsUpdated);
      window.removeEventListener("history-updated", handleHistoryUpdated);
    };
  }, []);

  const filteredMarkets = markets.filter((market) =>
    String(market.name || "").toLowerCase().includes(search.toLowerCase()),
  );

  const sortedHistoryRecords = [...historyRecords].sort((a, b) =>
    String(b.date || "").localeCompare(String(a.date || "")),
  );

  const closeMenu = () => setMenuOpen(false);

  

  return (
    <div className="app" id="home">
      <div className="top-strip">
        <div className="container top-strip-inner">
          <span>
            <Clock3 size={14} /> Market information and schedules
          </span>
          <span className="top-note">Demo website · Sample data only</span>
        </div>
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#home" onClick={closeMenu}>
            <span className="brand-mark">S</span>
            <span>
              SURYA<span className="brand-dark">MATKA</span>
              <small>MARKET INFORMATION</small>
            </span>
          </a>

          <button
            className="menu-toggle"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>

          <nav className={`nav-links ${menuOpen ? "nav-open" : ""}`}>
            <a href="#home" onClick={closeMenu}>
              Home
            </a>
            <a href="#markets" onClick={closeMenu}>
              Market List
            </a>
            <a href="#results" onClick={closeMenu}>
              Results
            </a>
            <a href="#about" onClick={closeMenu}>
              About Us
            </a>
          </nav>
        </div>
      </header>

      {dataMessage && <div className="container table-note" role="status">{dataMessage}</div>}

      <main>
        <section className="hero">
          <div className="container hero-content">
            <div className="hero-copy">
              <span className="section-tag">WELCOME TO SURYAMATKA</span>
              <h1>Market Information &amp; Results</h1>
              <p>
                Browse market schedules and published result information in a
                simple, easy-to-use layout.
              </p>
              <a href="#markets" className="primary-button">
                Explore Market List <ChevronRight size={18} />
              </a>
            </div>

            <div className="hero-panel">
              <div className="hero-panel-heading">
                <CalendarDays size={21} />
                <span>Market Directory</span>
              </div>
              <div className="hero-panel-number">{markets.length.toString().padStart(2, "0")}</div>
              <p>Sample market listings</p>
              <div className="hero-panel-divider" />
              <span className="hero-panel-footnote">
                Information shown is for frontend demonstration only.
              </span>
            </div>
          </div>
        </section>

        <section className="notice-wrap">
          <div className="container notice">
            <span className="notice-icon">i</span>
            <p>
              <strong>Demo notice:</strong> All market entries and results on
              this page are sample data, not verified live results.
            </p>
          </div>
        </section>

        <section className="section container" id="markets">
          <div className="section-heading">
            <div>
              <span className="section-tag">MARKET DIRECTORY</span>
              <h2>Market List</h2>
              <p>Browse the market schedule managed from your admin dashboard.</p>
            </div>

            <label className="search-box">
              <Search size={18} />
              <input
                type="search"
                placeholder="Search market..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search markets"
              />
            </label>
          </div>

          <div className="market-grid">
            {filteredMarkets.length > 0 ? (
              filteredMarkets.map((market) => (
                <article
                  className="market-card clickable-card"
                  key={market.name}
                  role="button"
                  tabIndex={0}
                  aria-label={`View ${market.name} details`}
                  onClick={() =>
                    navigate(
                      `/markets/${market.name.toLowerCase().replace(/\s+/g, "-")}`,
                    )
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      navigate(
                        `/markets/${market.name.toLowerCase().replace(/\s+/g, "-")}`,
                      );
                    }
                  }}
                >
                  {" "}
                  <div className="market-card-heading">
                    <span className="market-letter">S</span>
                    <span className="schedule-badge">SCHEDULE</span>
                  </div>
                  <h3>{market.name}</h3>
                  <div className="result-label">Sample result</div>
                  <div className="result-number">{market.result}</div>
                  <div className="market-card-footer">
                    <span>
                      <Clock3 size={15} /> Market timing
                    </span>
                    <strong>{market.time}</strong>
                  </div>
                </article>
              ))
            ) : (
              <div className="empty-state">
                No markets found for "{search}".
              </div>
            )}
          </div>
        </section>

        <section className="results-section" id="results">
          <div className="container section">
            <div className="section-heading">
              <div>
                <span className="section-tag">RESULT ARCHIVE</span>
                <h2>Recent Result Information</h2>
                <p>Latest historical records saved through the admin dashboard.</p>
              </div>
            </div>

            <div className="table-wrapper">
              <table className="results-table">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Date</th>
                    <th>Sample result</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedHistoryRecords.length > 0 ? (
                    sortedHistoryRecords.slice(0, 10).map((item) => (
                      <tr key={getRecordKey(item)}>
                        <td>{getWeekday(item.date)}</td>
                        <td>{item.date || "—"}</td>
                        <td>
                          <strong>{item.marketName || "Market"}</strong>
                          <div className="table-result">{item.result || "Not published"}</div>
                        </td>
                        <td>
                          <span className={item.result && item.result !== "Not published" ? "status status-demo" : "status status-pending"}>
                            {item.result && item.result !== "Not published" ? "Published" : "Pending"}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4">No historical results have been published yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="table-note">
              Showing the latest saved historical results. Results are provided for informational display only.
            </p>
          </div>
        </section>

        <section className="about-section" id="about">
          <div className="container about-inner">
            <span className="section-tag">ABOUT THIS WEBSITE</span>
            <h2>Simple Market Information</h2>
            <p>
              SuryaMatka displays market schedules and historical records managed through its admin dashboard and backend API.
            </p>
            <a href="#home" className="text-link">
              Back to top ↑
            </a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <a className="footer-brand" href="#home">
            SURYA MATKA
          </a>
          <p>© 2026 SuryaMatka · Market information</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
