# NSE F&O & Nifty 500 Research Terminal (Live GitHub Sync)

Revised 5-page **NSE F&O & Nifty 500 Research Terminal** modified to automatically fetch live market data from your GitHub repository (`arvinarora-ops/nse-alphadesk/main/market_data.json`) with cache-busting, tab-focus refresh, and periodic auto-sync.

## Live Browser Link

Open directly in any desktop, iPad, or mobile browser:
- **https://arvinarora-ops.github.io/nse-nifty500-research-terminal/**

## Live GitHub Data Feed

- **Primary (read-only):** `https://raw.githubusercontent.com/arvinarora-ops/nse-alphadesk/main/market_data.json`
- **Fallback mirror (read-only):** `https://arvinarora-ops.github.io/nse-alphadesk/market_data.json`
- Supports custom GitHub JSON or CSV URLs inside the dashboard via **GitHub / CSV** (auto-converts `github.com/.../blob/...` links to raw URLs), alongside Google Sheets CSV sync, local CSV upload, and the Chart & Screenshot Vault.

## Included Pages

1. **F&O & Nifty 500 Screener** — Live 81-stock universe, presets (`Relaxed Default`, `Strict All 4-Core`, `< ₹2,000`, `15m ORB`, `High RVOL`), 13 sortable columns, ATR Trade Plan & MTF position-sizing Inspector Drawer, and CSV / TradingView `.txt` export.
2. **Sector Rotation & RRG** — Live NSE sector index levels, `% Chg`, relative strength vs Nifty 50, 4-quadrant RRG matrix, and expandable constituent tables.
3. **Nifty 50 Option Chain** — Dynamically centered around the live Nifty 50 ATM strike with Support/Resistance zones, PCR, and sortable OI/IV columns.
4. **Top 50 Parameter Audit** — Full 4-Core + 4-Base rule scorecard across all synced stocks.
5. **Chart & Image Vault** — Local drag-and-drop / clipboard paste (`Ctrl+V` / `Cmd+V`) screenshot archive with fullscreen zoom lightbox.

## Files

- `index.html` — Self-contained browser-ready single-file HTML bundle.
- `nse_f_o_nifty_500_research_terminal.tsx` — Revised React/TypeScript source component.
