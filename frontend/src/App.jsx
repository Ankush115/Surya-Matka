import { useState } from "react";
import {
  Menu,
  X,
  Search,
  Clock3,
  CalendarDays,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { useEffect } from "react";
import { loadMarkets } from "./marketData";
import { loadResultHistory } from "./resultHistory";
import "./App.css";

export const markets = [
  { name: "KALYAN", time: "04:30 PM", result: "245-18-890" },
  { name: "MAIN BAZAR", time: "06:30 PM", result: "130-42-578" },
  { name: "MILAN DAY", time: "03:15 PM", result: "356-47-124" },
  { name: "RAJDHANI", time: "08:30 PM", result: "120-35-670" },
  { name: "KALYAN NIGHT", time: "09:30 PM", result: "Not published" },
  { name: "MILAN NIGHT", time: "10:00 PM", result: "Not published" },
];

// const weeklyResults = [
//   { day: "Monday", date: "Demo date", result: "245-18-890" },
//   { day: "Tuesday", date: "Demo date", result: "130-42-578" },
//   { day: "Wednesday", date: "Demo date", result: "356-47-124" },
//   { day: "Thursday", date: "Demo date", result: "120-35-670" },
//   { day: "Friday", date: "Demo date", result: "Not published" },
// ];

function App() {
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  // const [selectedMarket, setSelectedMarket] = useState(null);
  const navigate = useNavigate();

  const [markets, setMarkets] = useState(loadMarkets);
  const [historyRecords, setHistoryRecords] = useState(loadResultHistory);

  useEffect(() => {
    const refreshMarkets = () => setMarkets(loadMarkets());
    const refreshHistory = () => setHistoryRecords(loadResultHistory());

    window.addEventListener("focus", refreshMarkets);
    window.addEventListener("markets-updated", refreshMarkets);
    window.addEventListener("focus", refreshHistory);
    window.addEventListener("storage", refreshHistory);
    window.addEventListener("history-updated", refreshHistory);

    return () => {
      window.removeEventListener("focus", refreshMarkets);
      window.removeEventListener("markets-updated", refreshMarkets);
      window.removeEventListener("focus", refreshHistory);
      window.removeEventListener("storage", refreshHistory);
      window.removeEventListener("history-updated", refreshHistory);
    };
  }, []);

  const filteredMarkets = markets.filter((market) =>
    market.name.toLowerCase().includes(search.toLowerCase()),
  );

  const closeMenu = () => setMenuOpen(false);

  const recentHistory = [...historyRecords]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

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
              <div className="hero-panel-number">
                {String(markets.length).padStart(2, "0")}
              </div>
              <p>
                {markets.length === 1 ? "Market listing" : "Market listings"}
              </p>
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
              <p>Browse the sample market schedule below.</p>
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

                    <span
                      className={`market-status ${
                        market.result &&
                        market.result.trim() !== "" &&
                        market.result.trim().toLowerCase() !== "not published"
                          ? "market-status-published"
                          : "market-status-pending"
                      }`}
                    >
                      {market.result &&
                      market.result.trim() !== "" &&
                      market.result.trim().toLowerCase() !== "not published"
                        ? "RESULT PUBLISHED"
                        : "RESULT PENDING"}
                    </span>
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
                <p>A sample table layout for published market information.</p>
              </div>
            </div>

            <div className="table-wrapper">
              <table className="results-table">
                <thead>
                  <tr>
                    <th>Market Name</th>
                    <th>Date</th>
                    <th>Result</th>
                  </tr>
                </thead>

                <tbody>
                  {recentHistory.length > 0 ? (
                    recentHistory.map((record) => (
                      <tr key={record.id}>
                        <td>{record.marketName}</td>
                        <td>{record.date}</td>
                        <td className="table-result">{record.result}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3">No historical results available yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p className="table-note">
              Dates and results are placeholders and should be replaced with
              verified information when your data source is ready.
            </p>

            <div className="view-all-results-wrapper">
              <Link to="/results" className="view-all-results-btn">
                View All Results <ChevronRight size={18} />
              </Link>
            </div>
          </div>
        </section>

        <section className="about-section" id="about">
          <div className="container about-inner">
            <span className="section-tag">ABOUT THIS WEBSITE</span>
            <h2>Simple Market Information</h2>
            <p>
              SuryaMatka is being developed as a responsive information website.
              Market schedules and results can be connected to a database in a
              later development step.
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
          <p>© 2026 SuryaMatka · Frontend demonstration</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
