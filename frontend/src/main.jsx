import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import MarketDetails from "./MarketDetails.jsx";
import ResultHistory from "./ResultHistory.jsx";
import Admin from "./Admin.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/markets/:slug" element={<MarketDetails />} />
        <Route path="/admin" element={<Admin />} />
        <Route
          path="*"
          element={
            <main className="container section">
              <h1>Page not found</h1>
              <a className="text-link" href="/">
                Return to homepage
              </a>
            </main>
          }
        />
        <Route path="/results" element={<ResultHistory />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
