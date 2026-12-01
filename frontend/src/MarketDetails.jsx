import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Clock3 } from "lucide-react";
// import { markets } from "./App";
import { loadMarkets } from "./marketData";
import "./App.css";

function MarketDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const market = loadMarkets().find(
    (item) => item.name.toLowerCase().replace(/\s+/g, "-") === slug,
  );

  if (!market) {
    return (
      <main className="container section">
        <h1>Market not found</h1>
        <p className="detail-description">
          This market does not exist in the current demo data.
        </p>
        <button className="back-button" onClick={() => navigate("/")}>
          <ArrowLeft size={17} />
          Back to Home
        </button>
      </main>
    );
  }

  return (
    <div className="app">
      <header className="site-header">
        <div className="container header-inner">
          <a
            className="brand"
            href="/"
            onClick={(event) => {
              event.preventDefault();
              navigate("/");
            }}
          >
            <span className="brand-mark">S</span>
            <span>
              SURYA<span className="brand-dark">MATKA</span>
              <small>MARKET INFORMATION</small>
            </span>
          </a>
        </div>
      </header>

      <main className="market-detail-page">
        <div className="container section">
          <button className="back-button" onClick={() => navigate("/")}>
            <ArrowLeft size={17} />
            Back to Market List
          </button>

          <div className="detail-hero">
            <span className="section-tag">MARKET DETAILS</span>
            <h1>{market.name}</h1>
            <p>Market schedule and published information</p>
          </div>

          <div className="detail-grid">
            <article className="detail-card">
              <span className="detail-label">Market name</span>
              <h2>{market.name}</h2>
            </article>

            <article className="detail-card">
              <span className="detail-label">Scheduled timing</span>
              <h2>
                <Clock3 size={18} /> {market.time}
              </h2>
            </article>

            <article className="detail-card">
              <span className="detail-label">Sample result</span>
              <h2 className="detail-result">{market.result}</h2>
            </article>
          </div>

          <section className="detail-table-section">
            <h2>Market Information</h2>
            <p className="detail-description">
              This is demonstration data. Verified market information can be
              added when a suitable data source is connected.
            </p>

            <div className="table-wrapper">
              <table className="results-table">
                <thead>
                  <tr>
                    <th>Information</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Market</td>
                    <td>{market.name}</td>
                  </tr>
                  <tr>
                    <td>Scheduled time</td>
                    <td>{market.time}</td>
                  </tr>
                  <tr>
                    <td>Sample result</td>
                    <td className="table-result">{market.result}</td>
                  </tr>
                  <tr>
                    <td>Data status</td>
                    <td>
                      <span className="status status-demo">
                        Demonstration only
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <button
            className="back-button bottom-back-button"
            onClick={() => navigate("/")}
          >
            <ArrowLeft size={17} />
            Back to Market List
          </button>
        </div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <a className="footer-brand" href="/">
            SURYA MATKA
          </a>
          <p>© 2026 SuryaMatka · Frontend demonstration</p>
        </div>
      </footer>
    </div>
  );
}

export default MarketDetails;
