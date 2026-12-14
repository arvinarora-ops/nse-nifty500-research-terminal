import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart2,
  Calculator,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Compass,
  Crosshair,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Filter,
  Flame,
  GitBranch,
  Globe,
  Image as ImageIcon,
  Layers,
  Maximize2,
  PieChart,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Trash2,
  Upload,
  X,
  XCircle,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

/**
 * ============================================================================
 * NSE F&O & NIFTY 500 RESEARCH TERMINAL
 * Live GitHub-Synced Desktop & iPad Financial Terminal
 * Auto-syncs from arvinarora-ops/nse-alphadesk/main/market_data.json
 * ============================================================================
 */

// ----------------------------------------------------------------------------
// 0. GITHUB LIVE DATA FEED CONFIGURATION & STORAGE KEYS
// ----------------------------------------------------------------------------
const DEFAULT_GITHUB_DATA_URL =
  'https://arvinarora-ops.github.io/nse-alphadesk/market_data.json';
const FALLBACK_GITHUB_PAGES_DATA_URL =
  'https://cdn.jsdelivr.net/gh/arvinarora-ops/nse-alphadesk@main/market_data.json';
const RAW_GITHUB_FALLBACK_URL =
  'https://raw.githubusercontent.com/arvinarora-ops/nse-alphadesk/main/market_data.json';
const GITHUB_SOURCE_BLOB_URL =
  'https://github.com/arvinarora-ops/nse-alphadesk/blob/main/market_data.json';

const GITHUB_URL_STORAGE_KEY = 'nse_n500_terminal_github_url_v1';
const SYNC_MODE_STORAGE_KEY = 'nse_n500_terminal_sync_mode_v1';
const SYNC_INTERVAL_STORAGE_KEY = 'nse_n500_terminal_sync_interval_v1';
const SHEET_URL_STORAGE_KEY = 'nse_n500_terminal_sheet_url_v1';

// Sector label normalization from GitHub market_data.json -> Terminal sector names
const GITHUB_SECTOR_MAP: Record<string, string> = {
  IT: 'Nifty IT',
  'Nifty IT': 'Nifty IT',
  Banking: 'Nifty Bank',
  'Private Banks': 'Nifty Bank',
  'Nifty Bank': 'Nifty Bank',
  'PSU Bank': 'Nifty PSU Bank',
  'PSU Banks': 'Nifty PSU Bank',
  'Nifty PSU Bank': 'Nifty PSU Bank',
  'Financial Services': 'Nifty Fin Service',
  'Nifty Fin Service': 'Nifty Fin Service',
  Pharma: 'Nifty Pharma',
  'Nifty Pharma': 'Nifty Pharma',
  Auto: 'Nifty Auto',
  'Nifty Auto': 'Nifty Auto',
  FMCG: 'Nifty FMCG',
  'Nifty FMCG': 'Nifty FMCG',
  Metal: 'Nifty Metal',
  'Nifty Metal': 'Nifty Metal',
  Energy: 'Nifty Energy',
  'Nifty Energy': 'Nifty Energy',
  Infra: 'Nifty Infra',
  'Nifty Infra': 'Nifty Infra',
  Realty: 'Nifty Realty',
  'Nifty Realty': 'Nifty Realty',
  Consumption: 'Nifty Consumer',
  'Nifty Consumer': 'Nifty Consumer',
  Media: 'Nifty Media',
  'Nifty Media': 'Nifty Media',
};

// Active NSE F&O constituents for accurate NIFTY F&O vs NIFTY 500 universe tagging
const NSE_FO_SYMBOLS = new Set([
  'ADANIGREEN', 'ADANIPORTS', 'ALKEM', 'APOLLOHOSP', 'ASHOKLEY', 'AUBANK',
  'AUROPHARMA', 'AXISBANK', 'BAJAJ-AUTO', 'BAJAJFINSV', 'BAJFINANCE',
  'BANDHANBNK', 'BANKBARODA', 'BEL', 'BHARATFORG', 'BHARTIARTL', 'BIOCON',
  'BPCL', 'BSE', 'CANBK', 'CHOLAFIN', 'CIPLA', 'COALINDIA', 'COFORGE',
  'DABUR', 'DIVISLAB', 'DRREDDY', 'EICHERMOT', 'FEDERALBNK', 'GAIL', 'HAL',
  'HCLTECH', 'HDFCAMC', 'HDFCBANK', 'HDFCLIFE', 'HEROMOTOCO', 'HINDALCO',
  'ICICIBANK', 'ICICIGI', 'ICICIPRULI', 'IDFCFIRSTB', 'INDIANB', 'INDUSINDBK',
  'INFY', 'IOC', 'ITC', 'JINDALSTEL', 'JIOFIN', 'JSWSTEEL', 'KOTAKBANK',
  'KPITTECH', 'LT', 'LTIM', 'LTTS', 'LUPIN', 'M&M', 'MARUTI', 'MAXHEALTH',
  'MOTHERSON', 'MPHASIS', 'MUTHOOTFIN', 'NATIONALUM', 'NMDC', 'NTPC', 'ONGC',
  'PERSISTENT', 'PFC', 'PNB', 'POWERGRID', 'RECLTD', 'RELIANCE', 'SAIL',
  'SBICARD', 'SBILIFE', 'SBIN', 'SHRIRAMFIN', 'SUNPHARMA', 'TATAELXSI',
  'TATAMOTORS', 'TATAPOWER', 'TATASTEEL', 'TCS', 'TECHM', 'TORNTPHARM',
  'TRENT', 'TVSMOTOR', 'UNIONBANK', 'VEDL', 'WIPRO', 'ZYDUSLIFE',
]);

// ----------------------------------------------------------------------------
// 1. FALLBACK MARKET SNAPSHOT (REPLACED IMMEDIATELY BY LIVE GITHUB FEED)
// ----------------------------------------------------------------------------
const INITIAL_MARKET_SNAPSHOT = {
  niftySpot: 25698.9,
  niftyChangePct: 0.2,
  sensexSpot: 83796.94,
  sensexChangePct: 0.52,
  secondaryIndexLabel: 'SENSEX',
  secondaryIndexSpot: 83796.94,
  secondaryIndexChangePct: 0.52,
  indiaVix: 15.01,
  indiaVixChangePct: -1.63,
  hasLiveVix: true,
  breadthAdvances: 23,
  breadthDeclines: 5,
  breadthPctAbove20: 72.0,
  breadthRegime: 'Snapshot',
  midcap100ChangePct: -0.04,
  smallcap100ChangePct: 0.13,
  miniSector1Label: 'Midcap 100',
  miniSector1ChangePct: -0.04,
  miniSector2Label: 'Smallcap 100',
  miniSector2ChangePct: 0.13,
  contextBadge:
    'Connecting to GitHub live feed (arvinarora-ops/nse-alphadesk/market_data.json)...',
  weeklyExpiry: '10 Dec 2026',
  maxPain: 25700,
  atmStrike: 25700,
  supportRange: '25,500 – 25,600',
  resistanceRange: '25,800 – 25,900',
  pcrWeekly: 1.04,
  pcrLabel: 'Mild Bullish / Put Support',
  optionChainIsLive: false,
  niftyLotSize: 75,
  lastUpdated: 'Connecting to GitHub...',
  lastTradingDate: '2026-12-04',
  dataSource: 'Fallback Snapshot',
};

// ----------------------------------------------------------------------------
// 2. PRE-POPULATED 28 VERIFIED DEC 04, 2026 NSE F&O & NIFTY 500 STOCKS
// ----------------------------------------------------------------------------
const INITIAL_STOCKS = [
  // === GAINERS (23) ===
  {
    symbol: 'HCLTECH',
    name: 'HCL Technologies Ltd',
    sector: 'Nifty IT',
    universe: 'NIFTY F&O',
    ltp: 1438.8,
    changePct: 4.37,
    volume: 5110000,
    rvol: 2.34,
    rvolChangePct: 68.4,
    rsi: 68.2,
    atrPct: 2.4,
    stochK: 82.5,
    stochD: 71.2,
    ema9: 1404.2,
    ema21: 1388.5,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'BREAKOUT',
    pcr: 1.28,
    oiChangePct: 14.2,
    high: 1446.5,
    low: 1384.0,
    prevClose: 1378.55,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'AXISBANK',
    name: 'Axis Bank Ltd',
    sector: 'Nifty Bank',
    universe: 'NIFTY F&O',
    ltp: 1192.4,
    changePct: 2.52,
    volume: 9840000,
    rvol: 1.92,
    rvolChangePct: 48.6,
    rsi: 64.5,
    atrPct: 2.1,
    stochK: 76.4,
    stochD: 65.8,
    ema9: 1174.0,
    ema21: 1162.5,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'BREAKOUT',
    pcr: 1.19,
    oiChangePct: 11.4,
    high: 1198.0,
    low: 1164.2,
    prevClose: 1163.1,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'KOTAKBANK',
    name: 'Kotak Mahindra Bank Ltd',
    sector: 'Nifty Bank',
    universe: 'NIFTY F&O',
    ltp: 529.95,
    changePct: 2.44,
    volume: 11250000,
    rvol: 1.88,
    rvolChangePct: 44.2,
    rsi: 63.1,
    atrPct: 2.0,
    stochK: 74.8,
    stochD: 64.1,
    ema9: 521.4,
    ema21: 516.8,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'BREAKOUT',
    pcr: 1.15,
    oiChangePct: 9.8,
    high: 533.4,
    low: 517.8,
    prevClose: 517.3,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'BANKBARODA',
    name: 'Bank of Baroda',
    sector: 'Nifty PSU Bank',
    universe: 'NIFTY F&O',
    ltp: 254.6,
    changePct: 2.35,
    volume: 14620000,
    rvol: 2.05,
    rvolChangePct: 52.0,
    rsi: 62.8,
    atrPct: 2.5,
    stochK: 73.2,
    stochD: 62.0,
    ema9: 249.8,
    ema21: 246.4,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'BREAKOUT',
    pcr: 1.12,
    oiChangePct: 12.6,
    high: 256.1,
    low: 249.0,
    prevClose: 248.75,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'SBIN',
    name: 'State Bank of India',
    sector: 'Nifty PSU Bank',
    universe: 'NIFTY F&O',
    ltp: 868.4,
    changePct: 2.15,
    volume: 16480000,
    rvol: 1.78,
    rvolChangePct: 39.5,
    rsi: 61.9,
    atrPct: 2.2,
    stochK: 71.5,
    stochD: 63.4,
    ema9: 856.2,
    ema21: 849.0,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'BREAKOUT',
    pcr: 1.16,
    oiChangePct: 10.2,
    high: 872.5,
    low: 851.0,
    prevClose: 850.1,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'TECHM',
    name: 'Tech Mahindra Ltd',
    sector: 'Nifty IT',
    universe: 'NIFTY F&O',
    ltp: 1718.5,
    changePct: 2.0,
    volume: 3420000,
    rvol: 1.64,
    rvolChangePct: 31.8,
    rsi: 60.4,
    atrPct: 2.3,
    stochK: 69.2,
    stochD: 61.5,
    ema9: 1696.0,
    ema21: 1684.5,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'BREAKOUT',
    pcr: 1.09,
    oiChangePct: 8.4,
    high: 1726.0,
    low: 1686.0,
    prevClose: 1684.8,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'CANBK',
    name: 'Canara Bank',
    sector: 'Nifty PSU Bank',
    universe: 'NIFTY F&O',
    ltp: 108.9,
    changePct: 1.92,
    volume: 22400000,
    rvol: 1.72,
    rvolChangePct: 36.2,
    rsi: 59.8,
    atrPct: 2.7,
    stochK: 68.4,
    stochD: 60.2,
    ema9: 107.2,
    ema21: 106.1,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'BREAKOUT',
    pcr: 1.08,
    oiChangePct: 9.1,
    high: 109.6,
    low: 106.8,
    prevClose: 106.85,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'BEL',
    name: 'Bharat Electronics Ltd',
    sector: 'Nifty Defence',
    universe: 'NIFTY F&O',
    ltp: 316.8,
    changePct: 1.88,
    volume: 18920000,
    rvol: 1.95,
    rvolChangePct: 49.4,
    rsi: 65.2,
    atrPct: 2.8,
    stochK: 78.1,
    stochD: 66.8,
    ema9: 311.5,
    ema21: 307.2,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'BREAKOUT',
    pcr: 1.22,
    oiChangePct: 13.5,
    high: 319.4,
    low: 310.8,
    prevClose: 310.95,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'TCS',
    name: 'Tata Consultancy Services Ltd',
    sector: 'Nifty IT',
    universe: 'NIFTY F&O',
    ltp: 4218.0,
    changePct: 1.84,
    volume: 2860000,
    rvol: 1.58,
    rvolChangePct: 28.4,
    rsi: 61.2,
    atrPct: 1.8,
    stochK: 72.4,
    stochD: 64.9,
    ema9: 4168.0,
    ema21: 4142.0,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'BREAKOUT',
    pcr: 1.14,
    oiChangePct: 7.2,
    high: 4232.0,
    low: 4148.0,
    prevClose: 4141.8,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'BHEL',
    name: 'Bharat Heavy Electricals Ltd',
    sector: 'Nifty Energy',
    universe: 'NIFTY F&O',
    ltp: 258.9,
    changePct: 1.76,
    volume: 19450000,
    rvol: 1.66,
    rvolChangePct: 33.1,
    rsi: 58.6,
    atrPct: 3.4,
    stochK: 66.8,
    stochD: 59.4,
    ema9: 255.1,
    ema21: 252.8,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'BREAKOUT',
    pcr: 1.05,
    oiChangePct: 8.8,
    high: 261.2,
    low: 254.0,
    prevClose: 254.4,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'NATIONALUM',
    name: 'National Aluminium Co Ltd',
    sector: 'Nifty Metal',
    universe: 'NIFTY F&O',
    ltp: 246.5,
    changePct: 1.65,
    volume: 13840000,
    rvol: 1.81,
    rvolChangePct: 41.0,
    rsi: 62.4,
    atrPct: 3.1,
    stochK: 74.0,
    stochD: 65.1,
    ema9: 242.8,
    ema21: 239.5,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'BREAKOUT',
    pcr: 1.11,
    oiChangePct: 10.4,
    high: 248.9,
    low: 242.1,
    prevClose: 242.5,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'TATAPOWER',
    name: 'Tata Power Company Ltd',
    sector: 'Nifty Energy',
    universe: 'NIFTY F&O',
    ltp: 436.7,
    changePct: 1.48,
    volume: 10420000,
    rvol: 1.49,
    rvolChangePct: 24.5,
    rsi: 57.9,
    atrPct: 2.6,
    stochK: 64.2,
    stochD: 58.6,
    ema9: 431.8,
    ema21: 428.9,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'INSIDE',
    pcr: 1.04,
    oiChangePct: 6.5,
    high: 439.5,
    low: 430.2,
    prevClose: 430.35,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'HAL',
    name: 'Hindustan Aeronautics Ltd',
    sector: 'Nifty Defence',
    universe: 'NIFTY F&O',
    ltp: 4590.0,
    changePct: 1.42,
    volume: 1940000,
    rvol: 1.54,
    rvolChangePct: 26.8,
    rsi: 60.8,
    atrPct: 2.7,
    stochK: 70.1,
    stochD: 62.5,
    ema9: 4532.0,
    ema21: 4495.0,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'BREAKOUT',
    pcr: 1.13,
    oiChangePct: 7.9,
    high: 4618.0,
    low: 4524.0,
    prevClose: 4525.7,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'PFC',
    name: 'Power Finance Corporation Ltd',
    sector: 'Nifty Energy',
    universe: 'NIFTY F&O',
    ltp: 482.1,
    changePct: 1.34,
    volume: 8650000,
    rvol: 1.44,
    rvolChangePct: 21.2,
    rsi: 56.8,
    atrPct: 2.9,
    stochK: 61.4,
    stochD: 57.8,
    ema9: 477.5,
    ema21: 474.2,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'INSIDE',
    pcr: 1.02,
    oiChangePct: 5.8,
    high: 485.4,
    low: 475.1,
    prevClose: 475.7,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'RECLTD',
    name: 'REC Limited',
    sector: 'Nifty Energy',
    universe: 'NIFTY F&O',
    ltp: 534.8,
    changePct: 1.28,
    volume: 7480000,
    rvol: 1.38,
    rvolChangePct: 18.6,
    rsi: 56.2,
    atrPct: 2.8,
    stochK: 59.8,
    stochD: 56.1,
    ema9: 529.4,
    ema21: 526.0,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'INSIDE',
    pcr: 1.01,
    oiChangePct: 5.2,
    high: 538.2,
    low: 527.5,
    prevClose: 528.05,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'IRFC',
    name: 'Indian Railway Finance Corp',
    sector: 'Nifty PSU Bank',
    universe: 'NIFTY 500',
    ltp: 156.4,
    changePct: 1.15,
    volume: 28400000,
    rvol: 1.52,
    rvolChangePct: 25.4,
    rsi: 55.4,
    atrPct: 3.2,
    stochK: 62.0,
    stochD: 58.2,
    ema9: 154.8,
    ema21: 153.9,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'INSIDE',
    pcr: 0.98,
    oiChangePct: 4.4,
    high: 158.1,
    low: 154.2,
    prevClose: 154.6,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'NTPC',
    name: 'NTPC Limited',
    sector: 'Nifty Energy',
    universe: 'NIFTY F&O',
    ltp: 372.4,
    changePct: 1.12,
    volume: 12150000,
    rvol: 1.31,
    rvolChangePct: 14.8,
    rsi: 55.1,
    atrPct: 2.1,
    stochK: 58.4,
    stochD: 54.9,
    ema9: 369.2,
    ema21: 367.5,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'INSIDE',
    pcr: 1.03,
    oiChangePct: 4.9,
    high: 374.8,
    low: 368.1,
    prevClose: 368.3,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'ITC',
    name: 'ITC Limited',
    sector: 'Nifty FMCG',
    universe: 'NIFTY F&O',
    ltp: 478.2,
    changePct: 0.95,
    volume: 13200000,
    rvol: 1.22,
    rvolChangePct: 11.5,
    rsi: 54.6,
    atrPct: 1.6,
    stochK: 57.2,
    stochD: 53.8,
    ema9: 475.1,
    ema21: 473.4,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'INSIDE',
    pcr: 1.01,
    oiChangePct: 3.6,
    high: 480.4,
    low: 473.6,
    prevClose: 473.7,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'SAIL',
    name: 'Steel Authority of India Ltd',
    sector: 'Nifty Metal',
    universe: 'NIFTY F&O',
    ltp: 124.3,
    changePct: 0.88,
    volume: 16800000,
    rvol: 1.29,
    rvolChangePct: 15.2,
    rsi: 53.8,
    atrPct: 2.9,
    stochK: 56.1,
    stochD: 54.4,
    ema9: 123.1,
    ema21: 122.4,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'INSIDE',
    pcr: 0.97,
    oiChangePct: 4.1,
    high: 125.6,
    low: 122.8,
    prevClose: 123.2,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'HDFCBANK',
    name: 'HDFC Bank Ltd',
    sector: 'Nifty Bank',
    universe: 'NIFTY F&O',
    ltp: 1842.0,
    changePct: 0.85,
    volume: 14100000,
    rvol: 1.26,
    rvolChangePct: 12.4,
    rsi: 56.4,
    atrPct: 1.7,
    stochK: 60.5,
    stochD: 58.1,
    ema9: 1831.0,
    ema21: 1824.5,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'INSIDE',
    pcr: 1.06,
    oiChangePct: 4.8,
    high: 1849.5,
    low: 1825.0,
    prevClose: 1826.5,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'ICICIBANK',
    name: 'ICICI Bank Ltd',
    sector: 'Nifty Bank',
    universe: 'NIFTY F&O',
    ltp: 1324.5,
    changePct: 0.78,
    volume: 11850000,
    rvol: 1.19,
    rvolChangePct: 9.8,
    rsi: 55.8,
    atrPct: 1.8,
    stochK: 58.9,
    stochD: 57.2,
    ema9: 1317.4,
    ema21: 1313.0,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'INSIDE',
    pcr: 1.04,
    oiChangePct: 3.9,
    high: 1331.0,
    low: 1313.5,
    prevClose: 1314.25,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'INFY',
    name: 'Infosys Ltd',
    sector: 'Nifty IT',
    universe: 'NIFTY F&O',
    ltp: 1912.3,
    changePct: 0.68,
    volume: 6840000,
    rvol: 1.15,
    rvolChangePct: 8.2,
    rsi: 54.9,
    atrPct: 1.9,
    stochK: 55.4,
    stochD: 57.8, // Misses Stoch
    ema9: 1904.0,
    ema21: 1898.5,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'INSIDE',
    pcr: 0.99,
    oiChangePct: 3.1,
    high: 1921.0,
    low: 1897.0,
    prevClose: 1899.4,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'RELIANCE',
    name: 'Reliance Industries Ltd',
    sector: 'Nifty Energy',
    universe: 'NIFTY F&O',
    ltp: 1318.6,
    changePct: 0.62,
    volume: 10920000,
    rvol: 1.12,
    rvolChangePct: 6.4,
    rsi: 53.2,
    atrPct: 1.7,
    stochK: 52.8,
    stochD: 54.1, // Misses Stoch
    ema9: 1312.5,
    ema21: 1309.0,
    vwapAbove: true,
    supertrend: 'BULL',
    orb15m: 'INSIDE',
    pcr: 0.98,
    oiChangePct: 2.7,
    high: 1324.0,
    low: 1309.0,
    prevClose: 1310.5,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },

  // === LOSERS (5) ===
  {
    symbol: 'MAXHEALTH',
    name: 'Max Healthcare Institute Ltd',
    sector: 'Nifty Pharma',
    universe: 'NIFTY 500',
    ltp: 1048.5,
    changePct: -2.0,
    volume: 2840000,
    rvol: 1.46,
    rvolChangePct: 22.8,
    rsi: 41.2,
    atrPct: 2.6,
    stochK: 28.4,
    stochD: 36.1,
    ema9: 1064.0,
    ema21: 1072.5,
    vwapAbove: false,
    supertrend: 'BEAR',
    orb15m: 'BREAKDOWN',
    pcr: 0.78,
    oiChangePct: -6.4,
    high: 1071.0,
    low: 1042.0,
    prevClose: 1069.9,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'BAJAJFINSV',
    name: 'Bajaj Finserv Ltd',
    sector: 'Nifty Fin Service',
    universe: 'NIFTY F&O',
    ltp: 1612.4,
    changePct: -2.28,
    volume: 3920000,
    rvol: 1.62,
    rvolChangePct: 30.5,
    rsi: 38.6,
    atrPct: 2.4,
    stochK: 24.5,
    stochD: 33.2,
    ema9: 1642.0,
    ema21: 1658.0,
    vwapAbove: false,
    supertrend: 'BEAR',
    orb15m: 'BREAKDOWN',
    pcr: 0.72,
    oiChangePct: -8.9,
    high: 1652.0,
    low: 1604.0,
    prevClose: 1650.0,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'TRENT',
    name: 'Trent Limited',
    sector: 'Nifty Consumer',
    universe: 'NIFTY F&O',
    ltp: 3368.3,
    changePct: -2.63,
    volume: 2180000,
    rvol: 1.74,
    rvolChangePct: 38.0,
    rsi: 36.4,
    atrPct: 3.1,
    stochK: 21.8,
    stochD: 30.4,
    ema9: 3445.0,
    ema21: 3482.0,
    vwapAbove: false,
    supertrend: 'BEAR',
    orb15m: 'BREAKDOWN',
    pcr: 0.69,
    oiChangePct: -10.2,
    high: 3464.0,
    low: 3352.0,
    prevClose: 3459.3,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'BAJFINANCE',
    name: 'Bajaj Finance Ltd',
    sector: 'Nifty Fin Service',
    universe: 'NIFTY F&O',
    ltp: 6785.0,
    changePct: -2.8,
    volume: 2640000,
    rvol: 1.85,
    rvolChangePct: 44.6,
    rsi: 35.1,
    atrPct: 2.7,
    stochK: 19.4,
    stochD: 28.9,
    ema9: 6940.0,
    ema21: 7010.0,
    vwapAbove: false,
    supertrend: 'BEAR',
    orb15m: 'BREAKDOWN',
    pcr: 0.66,
    oiChangePct: -11.8,
    high: 6985.0,
    low: 6755.0,
    prevClose: 6980.45,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
  {
    symbol: 'ULTRACEMCO',
    name: 'UltraTech Cement Ltd',
    sector: 'Nifty Infra',
    universe: 'NIFTY F&O',
    ltp: 11869.0,
    changePct: -2.9,
    volume: 890000,
    rvol: 1.94,
    rvolChangePct: 49.1,
    rsi: 34.2,
    atrPct: 2.5,
    stochK: 18.2,
    stochD: 27.6,
    ema9: 12145.0,
    ema21: 12260.0,
    vwapAbove: false,
    supertrend: 'BEAR',
    orb15m: 'BREAKDOWN',
    pcr: 0.64,
    oiChangePct: -12.4,
    high: 12230.0,
    low: 11820.0,
    prevClose: 12223.5,
    updatedAt: 'Dec 04, 15:30',
    source: 'Snapshot',
  },
];

// ----------------------------------------------------------------------------
// 3. NIFTY 50 OPTION CHAIN (AROUND 25,700 ATM — DEC 10 WEEKLY EXPIRY)
// ----------------------------------------------------------------------------
const INITIAL_OPTION_CHAIN = [
  {
    strike: 25400,
    callOiCr: 0.42,
    callChgPct: -8.4,
    callIv: 14.8,
    putOiCr: 2.15,
    putChgPct: 42.6,
    putIv: 15.6,
    zone: 'Deep Support (S3)',
  },
  {
    strike: 25500,
    callOiCr: 0.78,
    callChgPct: -12.1,
    callIv: 14.5,
    putOiCr: 4.18,
    putChgPct: 86.4,
    putIv: 15.2,
    zone: 'Fortress Put Wall (S2)',
  },
  {
    strike: 25600,
    callOiCr: 1.24,
    callChgPct: 14.5,
    callIv: 14.2,
    putOiCr: 3.46,
    putChgPct: 68.2,
    putIv: 14.9,
    zone: 'Immediate Support (S1)',
  },
  {
    strike: 25700,
    callOiCr: 2.84,
    callChgPct: 52.8,
    callIv: 14.0,
    putOiCr: 2.96,
    putChgPct: 58.4,
    putIv: 14.6,
    zone: 'ATM & Weekly Max Pain (25,700)',
  },
  {
    strike: 25800,
    callOiCr: 4.12,
    callChgPct: 94.2,
    callIv: 13.8,
    putOiCr: 1.62,
    putChgPct: -18.5,
    putIv: 14.4,
    zone: 'Primary Call Wall (R1)',
  },
  {
    strike: 25900,
    callOiCr: 4.65,
    callChgPct: 76.4,
    callIv: 13.9,
    putOiCr: 0.88,
    putChgPct: -34.2,
    putIv: 14.5,
    zone: 'Resistance R2',
  },
  {
    strike: 26000,
    callOiCr: 5.82,
    callChgPct: 48.0,
    callIv: 14.1,
    putOiCr: 0.54,
    putChgPct: -41.0,
    putIv: 14.8,
    zone: 'Major Supply Ceiling (R3)',
  },
];

// ----------------------------------------------------------------------------
// 4. HELPER UTILITIES
// ----------------------------------------------------------------------------
const formatINR = (num) => {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return '—';
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(num));
};

const formatVolume = (vol) => {
  if (!vol || Number.isNaN(Number(vol))) return '0';
  const v = Number(vol);
  if (v >= 10000000) return `${(v / 10000000).toFixed(2)} Cr`;
  if (v >= 100000) return `${(v / 100000).toFixed(2)} L`;
  return v.toLocaleString('en-IN');
};

const getTradingViewUrl = (symbol) =>
  `https://www.tradingview.com/chart/?symbol=NSE%3A${encodeURIComponent(symbol)}`;

const cleanTickerSymbol = (raw) =>
  String(raw || '')
    .toUpperCase()
    .replace(/^NSE:/, '')
    .replace(/^BSE:/, '')
    .replace(/\.NS$/, '')
    .replace(/\.BO$/, '')
    .trim();

/**
 * Splits total traded volume into Buying vs Selling volume and computes
 * % more volume by dominant side (Buyers vs Sellers).
 * Uses explicit buyVolume/sellVolume when present; otherwise uses standard
 * OHLCV Intraday Candle-Path Decomposition.
 */
function computeVolumeOrderFlow(stock: any) {
  const totalVol = Math.max(0, Math.round(Number(stock.volume || 0)));
  let buyVol = 0;
  let sellVol = 0;
  let method: 'Exact Feed' | 'OHLCV Split' = 'OHLCV Split';

  if (
    Number.isFinite(Number(stock.buyVolume)) &&
    Number.isFinite(Number(stock.sellVolume)) &&
    Number(stock.buyVolume) + Number(stock.sellVolume) > 0
  ) {
    buyVol = Math.max(0, Math.round(Number(stock.buyVolume)));
    sellVol = Math.max(0, Math.round(Number(stock.sellVolume)));
    method = 'Exact Feed';
  } else if (totalVol > 0) {
    const high = Number(stock.high || 0);
    const low = Number(stock.low || 0);
    const close = Number(stock.ltp || 0);
    const range = high - low;
    let buyRatio = 0.5;

    if (range > 0 && close >= low && close <= high) {
      const rawOpen = Number(stock.open);
      const fallbackOpen = Number(stock.prevClose || close);
      const open =
        Number.isFinite(rawOpen) && rawOpen > 0
          ? Math.min(high, Math.max(low, rawOpen))
          : Math.min(high, Math.max(low, fallbackOpen));

      if (close >= open) {
        const buyPath = range;
        const sellPath = Math.max(0, open - low) + Math.max(0, high - close);
        buyRatio = buyPath / Math.max(buyPath + sellPath, 1e-9);
      } else {
        const buyPath = Math.max(0, high - open) + Math.max(0, close - low);
        const sellPath = range;
        buyRatio = buyPath / Math.max(buyPath + sellPath, 1e-9);
      }
    } else {
      const chg = Number(stock.changePct || 0);
      buyRatio = Math.min(0.85, Math.max(0.15, 0.5 + chg * 0.08));
    }

    buyRatio = Math.min(0.95, Math.max(0.05, buyRatio));
    buyVol = Math.round(totalVol * buyRatio);
    sellVol = Math.max(0, totalVol - buyVol);
  }

  const denom = Math.max(buyVol + sellVol, 1);
  const buyPct = Number(((buyVol / denom) * 100).toFixed(1));
  const sellPct = Number((100 - buyPct).toFixed(1));
  const signedEdgePct = Number((buyPct - sellPct).toFixed(1));
  const absEdgePct = Number(Math.abs(signedEdgePct).toFixed(1));
  const dominantSide: 'BUYERS' | 'SELLERS' | 'BALANCED' =
    signedEdgePct >= 1 ? 'BUYERS' : signedEdgePct <= -1 ? 'SELLERS' : 'BALANCED';
  const dominantRatio =
    dominantSide === 'BUYERS'
      ? Number((buyVol / Math.max(sellVol, 1)).toFixed(2))
      : Number((sellVol / Math.max(buyVol, 1)).toFixed(2));

  return {
    buyVol,
    sellVol,
    buyPct,
    sellPct,
    signedEdgePct,
    absEdgePct,
    dominantSide,
    dominantRatio,
    method,
  };
}

/**
 * Evaluates 4 Core Momentum rules + 4 Base rules for each stock
 */
function evaluateStock(stock) {
  const core1Ema = stock.ema9 > stock.ema21;
  const core2Stoch = stock.stochK > stock.stochD;
  const core3Supertrend = stock.supertrend === 'BULL';
  const core4Vwap = Boolean(stock.vwapAbove);

  const baseUnder2000 = stock.ltp < 2000;
  const baseLiquidity = stock.volume >= 500000 && stock.rvol >= 0.8;
  const baseRsi = stock.rsi >= 40 && stock.rsi <= 80;
  const baseAtr = stock.atrPct >= 1.5 && stock.atrPct <= 5.5;

  const coreScore = [core1Ema, core2Stoch, core3Supertrend, core4Vwap].filter(Boolean).length;
  const baseScore = [baseUnder2000, baseLiquidity, baseRsi, baseAtr].filter(Boolean).length;
  const totalScore = coreScore + baseScore;

  return {
    core1Ema,
    core2Stoch,
    core3Supertrend,
    core4Vwap,
    baseUnder2000,
    baseLiquidity,
    baseRsi,
    baseAtr,
    coreScore,
    baseScore,
    totalScore,
  };
}

/**
 * Computes ATR-based Entry, SL, T1 (1:2), T2 (1:3), Qty & MTF preview
 */
function computeTradePlan(stock, capital, riskPct, mtfLeverage) {
  const isLong = stock.changePct >= 0 || stock.supertrend === 'BULL';
  const atrPts = Math.max(stock.ltp * (stock.atrPct / 100), stock.ltp * 0.012);
  const riskPerShare = Number((atrPts * 0.55).toFixed(2));
  const entry = Number(stock.ltp.toFixed(2));
  const stopLoss = isLong
    ? Number((entry - riskPerShare).toFixed(2))
    : Number((entry + riskPerShare).toFixed(2));
  const target1 = isLong
    ? Number((entry + riskPerShare * 2).toFixed(2))
    : Number((entry - riskPerShare * 2).toFixed(2));
  const target2 = isLong
    ? Number((entry + riskPerShare * 3).toFixed(2))
    : Number((entry - riskPerShare * 3).toFixed(2));

  const maxRiskRupees = (capital * riskPct) / 100;
  const rawQty = riskPerShare > 0 ? Math.floor(maxRiskRupees / riskPerShare) : 0;
  const cashCapQty = entry > 0 ? Math.floor(capital / entry) : 0;
  const mtfCapQty = entry > 0 ? Math.floor((capital * mtfLeverage) / entry) : 0;

  const cashQty = Math.min(rawQty, cashCapQty);
  const mtfQty = Math.min(rawQty, mtfCapQty);
  const mtfMargin = Math.round((mtfQty * entry) / mtfLeverage);

  return {
    direction: isLong ? 'LONG' : 'SHORT',
    entry,
    stopLoss,
    target1,
    target2,
    riskPerShare,
    maxRiskRupees: Math.round(maxRiskRupees),
    cashQty,
    mtfQty,
    mtfMargin,
  };
}

/**
 * Multi-proxy resilient Yahoo Finance quote fetcher with per-request timeout
 */
async function fetchYahooQuoteWithFallback(symbol, timeoutMs = 5500) {
  const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol
  )}.NS?interval=1d&range=5d`;

  const endpoints = [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(yahooUrl)}`,
    `https://corsproxy.io/?${encodeURIComponent(yahooUrl)}`,
    yahooUrl,
  ];

  for (const url of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json();
      const result = data?.chart?.result?.[0];
      if (!result?.meta?.regularMarketPrice) continue;

      const meta = result.meta;
      const quote = result.indicators?.quote?.[0] || {};
      const volumes = (quote.volume || []).filter((v) => typeof v === 'number' && v > 0);
      const ltp = Number(meta.regularMarketPrice.toFixed(2));
      const prevClose = Number(
        (meta.chartPreviousClose || meta.previousClose || ltp).toFixed(2)
      );
      const changePct = prevClose > 0 ? Number((((ltp - prevClose) / prevClose) * 100).toFixed(2)) : 0;
      const latestVol = volumes.length > 0 ? volumes[volumes.length - 1] : meta.regularMarketVolume || 0;
      const avgVol =
        volumes.length > 1
          ? volumes.slice(0, -1).reduce((a, b) => a + b, 0) / (volumes.length - 1)
          : latestVol || 1;
      const rvol = Number(Math.max(0.2, Math.min(8, latestVol / Math.max(avgVol, 1))).toFixed(2));
      const rvolChangePct = Number(((rvol - 1) * 100).toFixed(1));
      const high = Number((meta.regularMarketDayHigh || ltp * 1.01).toFixed(2));
      const low = Number((meta.regularMarketDayLow || ltp * 0.99).toFixed(2));

      return {
        symbol: cleanTickerSymbol(symbol),
        name: meta.shortName || meta.longName || `${cleanTickerSymbol(symbol)} Ltd`,
        ltp,
        prevClose,
        changePct,
        volume: latestVol,
        rvol,
        rvolChangePct,
        high,
        low,
      };
    } catch {
      clearTimeout(timer);
    }
  }
  return null;
}

/**
 * Converts standard Google Sheets URLs into direct CSV export URLs
 */
function normalizeGoogleSheetsCsvUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.includes('output=csv') || trimmed.includes('format=csv')) return trimmed;
  const idMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch) return trimmed;
  const sheetId = idMatch[1];
  const gidMatch = trimmed.match(/gid=(\d+)/);
  const gid = gidMatch ? gidMatch[1] : '0';
  return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`;
}

/**
 * RFC-compliant CSV parser with smart header & alias detection
 */
function parseSmartCsv(csvText, sourceLabel = 'CSV Upload') {
  const lines = String(csvText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { rows: [], error: 'CSV must contain a header row and at least 1 data row.' };

  const splitRow = (line) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9%]/g, ''));
  const findCol = (aliases, fallback = -1) => {
    const idx = headers.findIndex((h) => aliases.some((a) => h === a || h.includes(a)));
    return idx !== -1 ? idx : fallback;
  };

  const cols = {
    symbol: findCol(['symbol', 'ticker', 'tradingsymbol', 'scrip', 'stock'], 0),
    name: findCol(['name', 'company'], -1),
    sector: findCol(['sector', 'industry'], -1),
    ltp: findCol(['ltp', 'price', 'close', 'last', 'cmp'], 1),
    changePct: findCol(['%chg', 'chg%', 'change%', 'changepct', 'pchange'], 2),
    volume: findCol(['volume', 'vol', 'qty'], 3),
    buyVolume: findCol(['buyvol', 'buyvolume', 'buyqty', 'buyingvol'], -1),
    sellVolume: findCol(['sellvol', 'sellvolume', 'sellqty', 'sellingvol'], -1),
    open: findCol(['open'], -1),
    rvol: findCol(['rvol', 'relvol'], -1),
    rvolChangePct: findCol(['rvolchg', 'rvol%', 'rvolchangepct'], -1),
    rsi: findCol(['rsi'], -1),
    atrPct: findCol(['atr%', 'atrpct', 'atr'], -1),
  };

  const cleanNum = (val) => {
    if (val === undefined || val === null || val === '') return NaN;
    return Number(String(val).replace(/[₹,%+\s]/g, '').replace(/,/g, ''));
  };

  const nowStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const parsed = [];

  lines.slice(1).forEach((line) => {
    const parts = splitRow(line);
    const sym = cleanTickerSymbol(parts[cols.symbol]);
    const ltp = cleanNum(parts[cols.ltp]);
    if (!sym || Number.isNaN(ltp) || ltp <= 0) return;

    const chg = cols.changePct !== -1 ? cleanNum(parts[cols.changePct]) : 0;
    const vol = cols.volume !== -1 ? cleanNum(parts[cols.volume]) : 1000000;
    const buyVol = cols.buyVolume !== -1 ? cleanNum(parts[cols.buyVolume]) : NaN;
    const sellVol = cols.sellVolume !== -1 ? cleanNum(parts[cols.sellVolume]) : NaN;
    const openVal = cols.open !== -1 ? cleanNum(parts[cols.open]) : NaN;
    const rvol = cols.rvol !== -1 ? cleanNum(parts[cols.rvol]) : 1.25;
    const rvolChg =
      cols.rvolChangePct !== -1 ? cleanNum(parts[cols.rvolChangePct]) : Number(((rvol - 1) * 100).toFixed(1));
    const rsi = cols.rsi !== -1 ? cleanNum(parts[cols.rsi]) : 55;
    const atr = cols.atrPct !== -1 ? cleanNum(parts[cols.atrPct]) : 2.3;

    parsed.push({
      symbol: sym,
      name: cols.name !== -1 && parts[cols.name] ? parts[cols.name] : `${sym} Ltd`,
      sector: cols.sector !== -1 && parts[cols.sector] ? parts[cols.sector] : 'Nifty 500',
      ltp,
      changePct: Number.isNaN(chg) ? 0 : chg,
      volume: Number.isNaN(vol) ? 1000000 : vol,
      buyVolume: Number.isNaN(buyVol) ? undefined : buyVol,
      sellVolume: Number.isNaN(sellVol) ? undefined : sellVol,
      open: Number.isNaN(openVal) ? undefined : openVal,
      rvol: Number.isNaN(rvol) ? 1.25 : rvol,
      rvolChangePct: Number.isNaN(rvolChg) ? 15 : rvolChg,
      rsi: Number.isNaN(rsi) ? 55 : rsi,
      atrPct: Number.isNaN(atr) ? 2.3 : atr,
      updatedAt: nowStr,
      source: sourceLabel,
    });
  });

  return { rows: parsed, error: parsed.length === 0 ? 'No valid stock rows found in CSV.' : null };
}

/**
 * Normalizes github.com blob URLs into raw.githubusercontent.com URLs
 */
function normalizeGitHubFileUrl(rawUrl: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return DEFAULT_GITHUB_DATA_URL;
  const blobMatch = trimmed.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/i);
  if (blobMatch) {
    return `https://raw.githubusercontent.com/${blobMatch[1]}/${blobMatch[2]}/${blobMatch[3]}`;
  }
  return trimmed;
}

function appendCacheBuster(rawUrl: string): string {
  const sep = rawUrl.includes('?') ? '&' : '?';
  return `${rawUrl}${sep}t=${Date.now()}`;
}

function fetchWithTimeout(url: string, ms = 10000): Promise<Response> {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return fetch(url, { signal: AbortSignal.timeout(ms), cache: 'no-store' });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(url, { signal: controller.signal, cache: 'no-store' }).finally(() =>
    clearTimeout(timer)
  );
}

function computeEmaSeries(values: number[], period: number): number {
  if (!values || values.length === 0) return 0;
  const k = 2 / (period + 1);
  let ema = values[0];
  for (let i = 1; i < values.length; i += 1) {
    ema = values[i] * k + ema * (1 - k);
  }
  return ema;
}

function roundToStrike(spot: number, step = 100): number {
  return Math.round(spot / step) * step;
}

function getNextWeeklyExpiryLabel(baseDateStr?: string): string {
  const base = baseDateStr ? new Date(`${baseDateStr}T12:00:00Z`) : new Date();
  const d = Number.isNaN(base.getTime()) ? new Date() : new Date(base.getTime());
  // NSE Nifty 50 weekly expiry (Tuesday; move forward at least 1 day if today is past expiry)
  const targetDay = 2; // Tuesday
  let delta = (targetDay - d.getUTCDay() + 7) % 7;
  if (delta === 0) delta = 7;
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Builds a dynamic 7-strike Nifty 50 option chain centered around live Nifty Spot
 * (uses payload.optionChain directly if ever supplied in GitHub JSON)
 */
function buildDynamicOptionChain(
  niftySpot: number,
  niftyChangePct: number,
  breadthAdvances: number,
  breadthDeclines: number,
  rawOptionChain?: any[]
) {
  if (Array.isArray(rawOptionChain) && rawOptionChain.length > 0) {
    return {
      rows: rawOptionChain,
      isLiveChain: true,
      atmStrike: roundToStrike(niftySpot, 100),
      maxPain: roundToStrike(niftySpot, 100),
      pcrWeekly: 1.0,
    };
  }

  const atm = roundToStrike(niftySpot, 100);
  const totalBreadth = Math.max(breadthAdvances + breadthDeclines, 1);
  const advRatio = breadthAdvances / totalBreadth;
  const pcrWeekly = Number(
    Math.max(0.65, Math.min(1.45, 0.72 + advRatio * 0.52 + niftyChangePct * 0.04)).toFixed(2)
  );
  const baseIv = Number(Math.max(11.5, Math.min(22.0, 14.2 - niftyChangePct * 0.6)).toFixed(1));
  const offsets = [-300, -200, -100, 0, 100, 200, 300];
  const zoneLabels: Record<number, string> = {
    [-300]: 'Deep Support (S3)',
    [-200]: 'Fortress Put Wall (S2)',
    [-100]: 'Immediate Support (S1)',
    [0]: `ATM & Weekly Max Pain (${atm.toLocaleString('en-IN')})`,
    [100]: 'Primary Call Wall (R1)',
    [200]: 'Resistance R2',
    [300]: 'Major Supply Ceiling (R3)',
  };

  const rows = offsets.map((off) => {
    const strike = atm + off;
    const callFactor = off < 0 ? 0.35 + (off + 300) / 350 : 2.6 + (off / 100) * 1.15;
    const putFactor = off > 0 ? 0.45 + (300 - off) / 350 : 2.8 + (-off / 100) * 0.85;
    const callOiCr = Number(Math.max(0.35, callFactor * (2 - pcrWeekly * 0.55)).toFixed(2));
    const putOiCr = Number(Math.max(0.4, putFactor * (0.55 + pcrWeekly * 0.55)).toFixed(2));
    const callChgPct = Number(
      ((off >= 0 ? 36 + off * 0.16 : -14 + off * 0.02) - niftyChangePct * 12).toFixed(1)
    );
    const putChgPct = Number(
      ((off <= 0 ? 44 - off * 0.14 : -24 - off * 0.05) + niftyChangePct * 14).toFixed(1)
    );
    const callIv = Number((baseIv + Math.abs(off) * 0.002 + (off < 0 ? 0.4 : -0.1)).toFixed(1));
    const putIv = Number((baseIv + 0.5 + Math.abs(off) * 0.0025 + (off < 0 ? 0.5 : 0)).toFixed(1));

    return {
      strike,
      callOiCr,
      callChgPct,
      callIv,
      putOiCr,
      putChgPct,
      putIv,
      zone: zoneLabels[off] || 'Active Strike',
    };
  });

  return {
    rows,
    isLiveChain: false,
    atmStrike: atm,
    maxPain: atm,
    pcrWeekly,
  };
}

/**
 * Transforms arvinarora-ops/nse-alphadesk market_data.json into full live terminal state
 */
function transformGitHubMarketData(payload: any, sourceUrl: string) {
  if (!payload || !Array.isArray(payload.stocks) || payload.stocks.length === 0) {
    return null;
  }

  const meta = payload.meta || {};
  const nifty = payload.nifty50 || {};
  const breadth = payload.breadth || {};
  const rawSectors = Array.isArray(payload.sectors) ? payload.sectors : [];
  const extraIndices = Array.isArray(payload.extraIndices) ? payload.extraIndices : [];

  const tradingDate = meta.lastTradingDate || '';
  const fetchedAt = meta.fetchedAt || new Date().toLocaleString('en-IN');
  const shortUpdatedAt = tradingDate
    ? `${tradingDate.slice(5)} • GitHub`
    : new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  const mappedStocks = payload.stocks
    .filter((item: any) => item && item.symbol && Number(item.price) > 0)
    .map((item: any) => {
      const sym = cleanTickerSymbol(item.symbol);
      const history = Array.isArray(item.history) ? item.history : [];
      const closes = history
        .map((bar: any) => Number(bar?.[4]))
        .filter((v: number) => Number.isFinite(v) && v > 0);
      const latestBar = history.length > 0 ? history[history.length - 1] : null;
      const prevBar = history.length > 1 ? history[history.length - 2] : null;

      const ltp = Number(Number(item.price).toFixed(2));
      const changePct = Number(Number(item.chg1d ?? 0).toFixed(2));
      const prevClose =
        prevBar && Number(prevBar[4]) > 0
          ? Number(Number(prevBar[4]).toFixed(2))
          : Number((ltp / (1 + changePct / 100 || 1)).toFixed(2));
      const open =
        latestBar && Number(latestBar[1]) > 0
          ? Number(Number(latestBar[1]).toFixed(2))
          : prevClose;
      const high =
        latestBar && Number(latestBar[2]) > 0 ? Number(Number(latestBar[2]).toFixed(2)) : ltp;
      const low =
        latestBar && Number(latestBar[3]) > 0 ? Number(Number(latestBar[3]).toFixed(2)) : ltp;

      const ema9 =
        closes.length >= 9
          ? Number(computeEmaSeries(closes, 9).toFixed(2))
          : Number((item.ema20 ? (ltp + Number(item.ema20)) / 2 : ltp * 0.996).toFixed(2));
      const ema21 =
        closes.length >= 21
          ? Number(computeEmaSeries(closes, 21).toFixed(2))
          : Number(Number(item.ema20 ?? ltp * 0.99).toFixed(2));

      const volume = Math.max(0, Math.round(Number(item.volume || 0)));
      const rvol = Number(Number(item.rvol || 1).toFixed(2));
      const rvolChangePct = Number(((rvol - 1) * 100).toFixed(1));
      const rsi = Number(Number(item.rsi ?? 50).toFixed(1));
      const atrPct = Number(Number(item.atrPct ?? 2.2).toFixed(2));
      const stochK = Number(Number(item.stochRsiK ?? (changePct >= 0 ? 68 : 34)).toFixed(1));
      const stochD = Number(Number(item.stochRsiD ?? (changePct >= 0 ? 60 : 40)).toFixed(1));
      const vwapAbove =
        item.vwap !== undefined && item.vwap !== null
          ? ltp >= Number(item.vwap)
          : Number(item.vwapPct ?? changePct) >= 0;
      const supertrend = String(item.supertrendDir || '')
        .toUpperCase()
        .startsWith('BULL')
        ? 'BULL'
        : 'BEAR';

      const boStatus = String(item.boStatus || '').toLowerCase();
      const closePosPct = Number(item.closePosPct ?? 50);
      const orb15m =
        boStatus.includes('breakout') || (changePct >= 0.9 && closePosPct >= 68 && vwapAbove)
          ? 'BREAKOUT'
          : 'INSIDE';

      const pcr = Number(
        Math.max(0.45, Math.min(1.65, 0.92 + (rsi - 50) * 0.014 + changePct * 0.03)).toFixed(2)
      );
      const oiChangePct = Number(
        Math.max(-18, Math.min(24, (rvol - 0.85) * 8 + changePct * 1.6)).toFixed(1)
      );

      const mappedSector =
        GITHUB_SECTOR_MAP[item.sector] ||
        (item.sector ? `Nifty ${item.sector}` : 'Nifty 500');
      const universe =
        item.universe || (NSE_FO_SYMBOLS.has(sym) ? 'NIFTY F&O' : 'NIFTY 500');

      return {
        symbol: sym,
        name: item.name || `${sym} Ltd`,
        sector: mappedSector,
        universe,
        ltp,
        changePct,
        volume,
        buyVolume: item.buyVolume,
        sellVolume: item.sellVolume,
        rvol,
        rvolChangePct,
        rsi,
        atrPct,
        stochK,
        stochD,
        ema9,
        ema21,
        vwapAbove,
        supertrend,
        orb15m,
        pcr,
        oiChangePct,
        open,
        high,
        low,
        prevClose,
        updatedAt: shortUpdatedAt,
        source: 'GitHub Live',
      };
    });

  // Map live sector indices from market_data.json
  const liveSectorsMap: Record<
    string,
    {
      name: string;
      level: number;
      changePct: number;
      rs1w: number;
      rs1m: number;
      quadrant: string;
      rsi: number;
    }
  > = {};

  rawSectors.forEach((sec: any) => {
    if (!sec || !sec.name) return;
    const mappedName = GITHUB_SECTOR_MAP[sec.name] || `Nifty ${sec.name}`;
    const rawQuad = String(sec.quadrant || '').toUpperCase();
    const quadrant = ['LEADING', 'IMPROVING', 'WEAKENING', 'LAGGING'].includes(rawQuad)
      ? rawQuad
      : Number(sec.rs1m ?? 0) >= 0
      ? Number(sec.chg1d ?? 0) >= 0
        ? 'LEADING'
        : 'IMPROVING'
      : 'LAGGING';
    liveSectorsMap[mappedName] = {
      name: mappedName,
      level: Number(Number(sec.price || 0).toFixed(2)),
      changePct: Number(Number(sec.chg1d ?? 0).toFixed(2)),
      rs1w: Number(Number(sec.rs1w ?? 0).toFixed(2)),
      rs1m: Number(Number(sec.rs1m ?? 0).toFixed(2)),
      quadrant,
      rsi: Number(Number(sec.rsi ?? 50).toFixed(1)),
    };
  });

  // Lookup optional extra indices (Sensex, India VIX, Midcap, Smallcap)
  const extraLookup = new Map<string, any>();
  [...rawSectors, ...extraIndices].forEach((entry: any) => {
    if (entry?.symbol) extraLookup.set(String(entry.symbol).toUpperCase(), entry);
    if (entry?.name) extraLookup.set(String(entry.name).toLowerCase(), entry);
  });

  const niftySpot = Number(Number(nifty.price || INITIAL_MARKET_SNAPSHOT.niftySpot).toFixed(2));
  const niftyChangePct = Number(Number(nifty.chg1d ?? 0).toFixed(2));

  const sensexEntry = extraLookup.get('^BSESN') || extraLookup.get('bse sensex');
  const bankNiftyEntry = extraLookup.get('^NSEBANK') || extraLookup.get('banking');
  const vixEntry = extraLookup.get('^INDIAVIX') || extraLookup.get('india vix');
  const midcapEntry = extraLookup.get('^NSEMDCP100') || extraLookup.get('midcap 100');
  const smallcapEntry = extraLookup.get('^CNXSC') || extraLookup.get('smallcap 100');
  const itEntry = extraLookup.get('^CNXIT') || extraLookup.get('it');
  const psuBankEntry = extraLookup.get('^CNXPSUBANK') || extraLookup.get('psu bank');

  const breadthAdvances = Number(
    breadth.advances ?? mappedStocks.filter((s: any) => s.changePct >= 0).length
  );
  const breadthDeclines = Number(
    breadth.declines ?? mappedStocks.filter((s: any) => s.changePct < 0).length
  );
  const breadthPctAbove20 = Number(Number(breadth.pctAbove20 ?? 50).toFixed(1));
  const breadthRegime = String(breadth.regime || (niftyChangePct >= 0 ? 'Risk-On' : 'Cautious'));

  const optionData = buildDynamicOptionChain(
    niftySpot,
    niftyChangePct,
    breadthAdvances,
    breadthDeclines,
    payload.optionChain
  );

  const supportLow = (optionData.atmStrike - 200).toLocaleString('en-IN');
  const supportHigh = (optionData.atmStrike - 100).toLocaleString('en-IN');
  const resLow = (optionData.atmStrike + 100).toLocaleString('en-IN');
  const resHigh = (optionData.atmStrike + 200).toLocaleString('en-IN');

  const pcrLabel =
    optionData.pcrWeekly >= 1.15
      ? 'Bullish / Strong Put Writing'
      : optionData.pcrWeekly >= 0.95
      ? 'Mild Bullish / Put Support'
      : 'Cautious / Call Overhead';

  const ema20Level = nifty.ema20 ? Math.round(Number(nifty.ema20)).toLocaleString('en-IN') : supportHigh;
  const high52wLevel = nifty.high52w ? Math.round(Number(nifty.high52w)).toLocaleString('en-IN') : resHigh;

  const updatedMarket = {
    ...INITIAL_MARKET_SNAPSHOT,
    niftySpot,
    niftyChangePct,
    sensexSpot: sensexEntry ? Number(Number(sensexEntry.price).toFixed(2)) : INITIAL_MARKET_SNAPSHOT.sensexSpot,
    sensexChangePct: sensexEntry ? Number(Number(sensexEntry.chg1d ?? 0).toFixed(2)) : INITIAL_MARKET_SNAPSHOT.sensexChangePct,
    secondaryIndexLabel: sensexEntry ? 'SENSEX' : 'BANK NIFTY',
    secondaryIndexSpot: sensexEntry
      ? Number(Number(sensexEntry.price).toFixed(2))
      : bankNiftyEntry
      ? Number(Number(bankNiftyEntry.price).toFixed(2))
      : INITIAL_MARKET_SNAPSHOT.sensexSpot,
    secondaryIndexChangePct: sensexEntry
      ? Number(Number(sensexEntry.chg1d ?? 0).toFixed(2))
      : bankNiftyEntry
      ? Number(Number(bankNiftyEntry.chg1d ?? 0).toFixed(2))
      : 0,
    indiaVix: vixEntry ? Number(Number(vixEntry.price).toFixed(2)) : INITIAL_MARKET_SNAPSHOT.indiaVix,
    indiaVixChangePct: vixEntry ? Number(Number(vixEntry.chg1d ?? 0).toFixed(2)) : 0,
    hasLiveVix: Boolean(vixEntry),
    breadthAdvances,
    breadthDeclines,
    breadthPctAbove20,
    breadthRegime,
    midcap100ChangePct: midcapEntry ? Number(Number(midcapEntry.chg1d ?? 0).toFixed(2)) : 0,
    smallcap100ChangePct: smallcapEntry ? Number(Number(smallcapEntry.chg1d ?? 0).toFixed(2)) : 0,
    miniSector1Label: midcapEntry ? 'Midcap 100' : 'Nifty IT',
    miniSector1ChangePct: midcapEntry
      ? Number(Number(midcapEntry.chg1d ?? 0).toFixed(2))
      : itEntry
      ? Number(Number(itEntry.chg1d ?? 0).toFixed(2))
      : 0,
    miniSector2Label: smallcapEntry ? 'Smallcap 100' : 'PSU Bank',
    miniSector2ChangePct: smallcapEntry
      ? Number(Number(smallcapEntry.chg1d ?? 0).toFixed(2))
      : psuBankEntry
      ? Number(Number(psuBankEntry.chg1d ?? 0).toFixed(2))
      : 0,
    contextBadge: `${breadthRegime} (${tradingDate || 'Live'}) • Support ${ema20Level} (20 EMA) | 52W High ${high52wLevel}`,
    weeklyExpiry: getNextWeeklyExpiryLabel(tradingDate),
    maxPain: optionData.maxPain,
    atmStrike: optionData.atmStrike,
    supportRange: `${supportLow} – ${supportHigh}`,
    resistanceRange: `${resLow} – ${resHigh}`,
    pcrWeekly: optionData.pcrWeekly,
    pcrLabel,
    optionChainIsLive: optionData.isLiveChain,
    lastUpdated: fetchedAt,
    lastTradingDate: tradingDate || new Date().toISOString().slice(0, 10),
    dataSource: sourceUrl,
  };

  return {
    market: updatedMarket,
    stocks: mappedStocks,
    optionChain: optionData.rows,
    liveSectors: liveSectorsMap,
    meta: {
      fetchedAt,
      lastTradingDate: tradingDate || 'Latest',
      stockCount: mappedStocks.length,
      sectorCount: Object.keys(liveSectorsMap).length,
      source: meta.source || 'GitHub market_data.json',
      sourceUrl,
    },
  };
}

const TV_SECTOR_TICKER_MAP: Record<string, string> = {
  Banking: 'NSE:BANKNIFTY',
  'Financial Services': 'NSE:CNXFINANCE',
  IT: 'NSE:CNXIT',
  Pharma: 'NSE:CNXPHARMA',
  Auto: 'NSE:CNXAUTO',
  FMCG: 'NSE:CNXFMCG',
  Metal: 'NSE:CNXMETAL',
  Energy: 'NSE:CNXENERGY',
  Infra: 'NSE:CNXINFRA',
  Realty: 'NSE:CNXREALTY',
  'PSU Bank': 'NSE:CNXPSUBANK',
};

async function overlayLiveTradingViewMarketData(payload: any): Promise<any> {
  if (!payload || !Array.isArray(payload.stocks) || !payload.stocks.length) return payload;
  try {
    const tickers = Array.from(
      new Set([
        'NSE:NIFTY',
        ...Object.values(TV_SECTOR_TICKER_MAP),
        ...payload.stocks.map((s: any) => `NSE:${String(s.symbol || '').replace(/\.NS$/i, '').toUpperCase()}`),
      ])
    );
    const cols = ['close', 'open', 'high', 'low', 'change', 'volume', 'RSI', 'EMA20', 'EMA50', 'EMA200', 'relative_volume_10d_calc'];
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7500);
    const resp = await fetch('https://scanner.tradingview.com/india/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ symbols: { tickers }, columns: cols }),
      signal: ctrl.signal,
      cache: 'no-store',
    });
    clearTimeout(timer);
    if (!resp.ok) return payload;
    const tvJson = await resp.json();
    if (!tvJson || !Array.isArray(tvJson.data) || !tvJson.data.length) return payload;

    const map = new Map<string, Record<string, any>>();
    for (const row of tvJson.data) {
      if (row && row.s && Array.isArray(row.d)) {
        const obj: Record<string, any> = {};
        cols.forEach((c, i) => { obj[c] = row.d[i]; });
        map.set(row.s, obj);
      }
    }

    const n50 = map.get('NSE:NIFTY');
    if (n50 && typeof n50.close === 'number' && payload.nifty50) {
      payload.nifty50.price = Number(n50.close.toFixed(2));
      if (typeof n50.change === 'number') payload.nifty50.chg1d = Number(n50.change.toFixed(2));
    }

    if (Array.isArray(payload.sectors)) {
      for (const sec of payload.sectors) {
        const tvSym = TV_SECTOR_TICKER_MAP[sec.name];
        const tv = tvSym ? map.get(tvSym) : null;
        if (tv && typeof tv.close === 'number') {
          sec.price = Number(tv.close.toFixed(2));
          if (typeof tv.change === 'number') sec.chg1d = Number(tv.change.toFixed(2));
        }
      }
    }

    let updated = 0;
    for (const s of payload.stocks) {
      const clean = String(s.symbol || '').replace(/\.NS$/i, '').toUpperCase();
      const tv = map.get(`NSE:${clean}`);
      if (!tv || typeof tv.close !== 'number' || tv.close <= 0) continue;
      s.price = Number(tv.close.toFixed(2));
      if (typeof tv.change === 'number') s.chg1d = Number(tv.change.toFixed(2));
      if (typeof tv.volume === 'number' && tv.volume > 0) s.volume = Math.round(tv.volume);
      if (typeof tv.RSI === 'number') s.rsi = Number(tv.RSI.toFixed(1));
      if (typeof tv.EMA20 === 'number') s.ema20 = Number(tv.EMA20.toFixed(2));
      if (typeof tv.EMA50 === 'number') s.ema50 = Number(tv.EMA50.toFixed(2));
      if (typeof tv.EMA200 === 'number') s.ema200 = Number(tv.EMA200.toFixed(2));
      if (typeof tv.relative_volume_10d_calc === 'number' && tv.relative_volume_10d_calc > 0) {
        s.rvol = Number(tv.relative_volume_10d_calc.toFixed(2));
      }
      if (typeof tv.high === 'number' && typeof tv.low === 'number' && tv.high > tv.low) {
        s.closePosPct = Number((((tv.close - tv.low) / (tv.high - tv.low)) * 100).toFixed(1));
      }
      updated++;
    }

    if (updated > 0) {
      const nowIST = new Date().toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
      }) + ' IST';
      const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
      payload.meta = {
        ...(payload.meta || {}),
        fetchedAt: nowIST,
        lastTradingDate: todayIST,
        source: `Live NSE Browser Feed (${updated} stocks via TradingView Live Scan)`,
      };
    }
  } catch {
    // Preserve GitHub snapshot cleanly if TradingView is unreachable
  }
  return payload;
}

/**
 * Fetches GitHub JSON (market_data.json) or GitHub CSV with Indian-ISP-safe mirrors + direct browser live NSE overlay
 */
async function fetchGitHubFeedWithFallback(configuredUrl: string) {
  const rawPrimary = normalizeGitHubFileUrl(configuredUrl);
  const isDefaultAlphadesk =
    rawPrimary === DEFAULT_GITHUB_DATA_URL ||
    rawPrimary === FALLBACK_GITHUB_PAGES_DATA_URL ||
    rawPrimary === RAW_GITHUB_FALLBACK_URL;

  const candidates = isDefaultAlphadesk
    ? [DEFAULT_GITHUB_DATA_URL, FALLBACK_GITHUB_PAGES_DATA_URL, RAW_GITHUB_FALLBACK_URL]
    : [rawPrimary, DEFAULT_GITHUB_DATA_URL, FALLBACK_GITHUB_PAGES_DATA_URL];

  let lastError = 'Unable to reach GitHub feed.';
  for (const url of candidates) {
    try {
      const timeoutMs = url.includes('raw.githubusercontent.com') ? 3500 : 7500;
      const res = await fetchWithTimeout(appendCacheBuster(url), timeoutMs);
      if (!res.ok) {
        lastError = `HTTP ${res.status} from ${url}`;
        continue;
      }
      const text = await res.text();
      const trimmed = text.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        const parsed = JSON.parse(trimmed);
        const liveParsed = await overlayLiveTradingViewMarketData(parsed);
        const transformed = transformGitHubMarketData(liveParsed, url);
        if (transformed) {
          return { kind: 'json' as const, data: transformed, url };
        }
        lastError = 'GitHub JSON file did not contain a valid stocks array.';
      } else {
        const csvResult = parseSmartCsv(text, 'GitHub CSV');
        if (!csvResult.error && csvResult.rows.length > 0) {
          return { kind: 'csv' as const, rows: csvResult.rows, url };
        }
        lastError = csvResult.error || 'Unrecognized GitHub file format.';
      }
    } catch (err: any) {
      lastError = err?.message || 'Network error while fetching GitHub file.';
    }
  }
  throw new Error(lastError);
}

const VAULT_STORAGE_KEY = 'nse_terminal_chart_vault_v1';

// ----------------------------------------------------------------------------
// 5. MAIN APPLICATION COMPONENT
// ----------------------------------------------------------------------------
export default function App() {
  // Navigation Page State ('screener' | 'sectors' | 'optionChain' | 'audit' | 'vault')
  const [activePage, setActivePage] = useState('screener');

  // Core Market & Stocks State
  const [market, setMarket] = useState(INITIAL_MARKET_SNAPSHOT);
  const [stocks, setStocks] = useState(INITIAL_STOCKS);
  const [optionChain, setOptionChain] = useState(INITIAL_OPTION_CHAIN);
  const [liveSectors, setLiveSectors] = useState<Record<string, any>>({});

  // Risk & Position Sizing State (Inspector defaults: ₹1,00,000 & 1% Risk)
  const [capital, setCapital] = useState(100000);
  const [riskPct, setRiskPct] = useState(1.0);
  const [mtfLeverage, setMtfLeverage] = useState(4);

  // Live GitHub & Web Sync Auto-Update State
  const [syncIntervalSec, setSyncIntervalSec] = useState(() => {
    try {
      const saved = localStorage.getItem(SYNC_INTERVAL_STORAGE_KEY);
      return saved !== null ? Number(saved) : 300; // Default 5m auto-sync
    } catch {
      return 300;
    }
  });
  const [countdownSec, setCountdownSec] = useState(0);
  const [syncMode, setSyncMode] = useState(() => {
    try {
      return localStorage.getItem(SYNC_MODE_STORAGE_KEY) || 'github';
    } catch {
      return 'github';
    }
  }); // 'github' | 'sheets' | 'yahoo' | 'both'
  const [githubUrl, setGithubUrl] = useState(() => {
    try {
      return localStorage.getItem(GITHUB_URL_STORAGE_KEY) || DEFAULT_GITHUB_DATA_URL;
    } catch {
      return DEFAULT_GITHUB_DATA_URL;
    }
  });
  const [githubMeta, setGithubMeta] = useState<any>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncHealth, setSyncHealth] = useState<'syncing' | 'live' | 'error'>('syncing');
  const [syncStatus, setSyncStatus] = useState('Connecting to GitHub live feed...');
  const [sortAnnouncement, setSortAnnouncement] = useState('');

  // GitHub Feed, Google Sheets & Local CSV Modal State
  const [showSheetsModal, setShowSheetsModal] = useState(false);
  const [sheetUrl, setSheetUrl] = useState(() => {
    try {
      return localStorage.getItem(SHEET_URL_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [csvImportMode, setCsvImportMode] = useState('merge'); // 'merge' | 'replace'
  const [csvImportSummary, setCsvImportSummary] = useState<any>(null);
  const csvFileInputRef = useRef<HTMLInputElement>(null);

  // Live Web Search Modal & Header Quick Search
  const [quickSearchInput, setQuickSearchInput] = useState('');
  const [showWebSearchModal, setShowWebSearchModal] = useState(false);
  const [webSearchQuery, setWebSearchQuery] = useState('');
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [webSearchFeedback, setWebSearchFeedback] = useState('');

  // Image Vault State (persisted safely in localStorage)
  const [vaultImages, setVaultImages] = useState(() => {
    try {
      const saved = localStorage.getItem(VAULT_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const [vaultFilterTicker, setVaultFilterTicker] = useState('ALL');
  const [uploadDraft, setUploadDraft] = useState({
    ticker: 'HCLTECH',
    timeframe: '15m ORB',
    setupTag: 'Breakout',
    entry: '',
    sl: '',
    target: '',
    notes: '',
    dataUrl: '',
    fileName: '',
  });
  const imageFileInputRef = useRef(null);

  // Page 1 Screener Filter & Sort States
  const [activePreset, setActivePreset] = useState('relaxed');
  const [universeFilter, setUniverseFilter] = useState('ALL');
  const [under2000Only, setUnder2000Only] = useState(false);
  const [orbOnly, setOrbOnly] = useState(false);
  const [strictCore4Only, setStrictCore4Only] = useState(false);
  const [highRvolOnly, setHighRvolOnly] = useState(false);
  const [tableSearch, setTableSearch] = useState('');
  const [screenerSortBy, setScreenerSortBy] = useState('changePct');
  const [screenerSortDir, setScreenerSortDir] = useState('desc');
  const [inspectedSymbol, setInspectedSymbol] = useState('HCLTECH');
  const [showInspector, setShowInspector] = useState(false);

  // Page 2 Sector Rotation & RRG Sort/Filter States
  const [quadrantFilter, setQuadrantFilter] = useState('ALL');
  const [expandedSector, setExpandedSector] = useState('Nifty IT');
  const [sectorSortBy, setSectorSortBy] = useState('changePct');
  const [sectorSortDir, setSectorSortDir] = useState('desc');
  const [constSortBy, setConstSortBy] = useState('changePct');
  const [constSortDir, setConstSortDir] = useState('desc');

  // Page 3 Option Chain Sort State
  const [oiSortBy, setOiSortBy] = useState('strike');
  const [oiSortDir, setOiSortDir] = useState('asc');

  // Page 4 Top 50 Parameter Audit Sort/Filter State
  const [auditSearch, setAuditSearch] = useState('');
  const [auditScoreFilter, setAuditScoreFilter] = useState('all');
  const [auditSortBy, setAuditSortBy] = useState('totalScore');
  const [auditSortDir, setAuditSortDir] = useState('desc');

  // Persist Vault Images & Sync Settings safely
  useEffect(() => {
    try {
      localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(vaultImages));
    } catch {
      // Quota exceeded: keep in memory without crashing
    }
  }, [vaultImages]);

  useEffect(() => {
    try {
      localStorage.setItem(GITHUB_URL_STORAGE_KEY, githubUrl);
      localStorage.setItem(SYNC_MODE_STORAGE_KEY, syncMode);
      localStorage.setItem(SYNC_INTERVAL_STORAGE_KEY, String(syncIntervalSec));
      localStorage.setItem(SHEET_URL_STORAGE_KEY, sheetUrl);
    } catch {
      // Ignore storage errors in private browsing
    }
  }, [githubUrl, syncMode, syncIntervalSec, sheetUrl]);

  // Global Escape Key Dismissal for Modals, Drawer & Lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (lightboxImage) {
        setLightboxImage(null);
      } else if (showUploadModal) {
        setShowUploadModal(false);
      } else if (showSheetsModal) {
        setShowSheetsModal(false);
      } else if (showWebSearchModal) {
        setShowWebSearchModal(false);
      } else if (showInspector) {
        setShowInspector(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxImage, showUploadModal, showSheetsModal, showWebSearchModal, showInspector]);

  // Global Paste Listener for Image Upload Modal / Vault
  useEffect(() => {
    const handlePaste = (e) => {
      if (!showUploadModal && activePage !== 'vault') return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => {
              setUploadDraft((prev) => ({
                ...prev,
                dataUrl: String(ev.target?.result || ''),
                fileName: `Clipboard_${new Date().toISOString().slice(11, 19).replace(/:/g, '-')}.png`,
              }));
              setShowUploadModal(true);
            };
            reader.readAsDataURL(file);
          }
          break;
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [showUploadModal, activePage]);

  // Shared Sort Toggle Helper & Visual Arrow Renderer
  const toggleSort = (col, activeCol, activeDir, setCol, setDir, defaultDir = 'desc', label = col) => {
    const nextDir = activeCol === col ? (activeDir === 'desc' ? 'asc' : 'desc') : defaultDir;
    if (activeCol === col) {
      setDir(nextDir);
    } else {
      setCol(col);
      setDir(nextDir);
    }
    setSortAnnouncement(
      `Sorted by ${label}, ${nextDir === 'asc' ? 'ascending' : 'descending'}`
    );
  };

  const renderSortIcon = (col, activeCol, activeDir) => {
    if (activeCol !== col) {
      return (
        <ArrowUpDown
          aria-hidden="true"
          className="w-3 h-3 text-slate-600 group-hover:text-slate-300 shrink-0"
        />
      );
    }
    return activeDir === 'asc' ? (
      <ArrowUp aria-hidden="true" className="w-3 h-3 text-cyan-400 shrink-0" />
    ) : (
      <ArrowDown aria-hidden="true" className="w-3 h-3 text-cyan-400 shrink-0" />
    );
  };

  // --------------------------------------------------------------------------
  // A. LIVE GITHUB & WEB SYNC ENGINE (GITHUB JSON/CSV + SHEETS + YAHOO)
  // --------------------------------------------------------------------------
  const isSyncingRef = useRef(false);
  const stocksRef = useRef(stocks);
  useEffect(() => {
    stocksRef.current = stocks;
  }, [stocks]);

  const mergeImportedRows = useCallback(
    (incomingRows, mode = 'merge') => {
      if (!incomingRows || incomingRows.length === 0) return { matched: 0, added: 0 };
      let matched = 0;
      let added = 0;

      setStocks((prev) => {
        const map = mode === 'replace' ? new Map() : new Map(prev.map((s) => [s.symbol, s]));
        incomingRows.forEach((row) => {
          const existing = map.get(row.symbol);
          if (existing) {
            matched += 1;
            map.set(row.symbol, {
              ...existing,
              ltp: row.ltp,
              changePct: row.changePct ?? existing.changePct,
              volume: row.volume || existing.volume,
              buyVolume: row.buyVolume ?? existing.buyVolume,
              sellVolume: row.sellVolume ?? existing.sellVolume,
              rvol: row.rvol || existing.rvol,
              rvolChangePct: row.rvolChangePct ?? existing.rvolChangePct,
              rsi: row.rsi || existing.rsi,
              atrPct: row.atrPct || existing.atrPct,
              open: row.open || existing.open,
              high: row.high || existing.high,
              low: row.low || existing.low,
              prevClose: row.prevClose || existing.prevClose,
              updatedAt: row.updatedAt,
              source: row.source,
            });
          } else {
            added += 1;
            const ltp = row.ltp;
            const bull = (row.changePct ?? 0) >= 0;
            map.set(row.symbol, {
              symbol: row.symbol,
              name: row.name || `${row.symbol} Ltd`,
              sector: row.sector || 'Nifty 500',
              universe: NSE_FO_SYMBOLS.has(row.symbol) ? 'NIFTY F&O' : 'NIFTY 500',
              ltp,
              changePct: row.changePct ?? 0,
              volume: row.volume || 1200000,
              buyVolume: row.buyVolume,
              sellVolume: row.sellVolume,
              rvol: row.rvol || 1.25,
              rvolChangePct: row.rvolChangePct ?? 18.0,
              rsi: row.rsi || (bull ? 58.5 : 42.0),
              atrPct: row.atrPct || 2.4,
              stochK: bull ? 68.0 : 32.0,
              stochD: bull ? 61.0 : 38.0,
              ema9: Number((ltp * (bull ? 0.99 : 1.01)).toFixed(2)),
              ema21: Number((ltp * (bull ? 0.98 : 1.02)).toFixed(2)),
              vwapAbove: bull,
              supertrend: bull ? 'BULL' : 'BEAR',
              orb15m: bull ? 'BREAKOUT' : 'INSIDE',
              pcr: bull ? 1.08 : 0.82,
              oiChangePct: bull ? 6.5 : -4.2,
              open: row.open,
              high: row.high || Number((ltp * 1.015).toFixed(2)),
              low: row.low || Number((ltp * 0.985).toFixed(2)),
              prevClose: row.prevClose || Number((ltp / (1 + (row.changePct || 0) / 100)).toFixed(2)),
              updatedAt: row.updatedAt,
              source: row.source,
            });
          }
        });
        return Array.from(map.values());
      });

      return { matched, added };
    },
    []
  );

  const syncFromGitHub = useCallback(
    async (overrideUrl?: string, importModeForCsv = 'replace') => {
      const targetUrl = overrideUrl !== undefined ? overrideUrl : githubUrl;
      const result = await fetchGitHubFeedWithFallback(targetUrl);
      if (result.kind === 'json') {
        const { market: nextMarket, stocks: nextStocks, optionChain: nextChain, liveSectors: nextSectors, meta } =
          result.data;
        setMarket(nextMarket);
        setStocks(nextStocks);
        setOptionChain(nextChain);
        setLiveSectors(nextSectors);
        setGithubMeta(meta);
        if (nextStocks.length > 0) {
          setInspectedSymbol((prev) =>
            nextStocks.some((s: any) => s.symbol === prev) ? prev : nextStocks[0].symbol
          );
        }
        return {
          count: nextStocks.length,
          summary: `GitHub Live • ${nextStocks.length} stocks (${meta.lastTradingDate} • ${meta.fetchedAt})`,
          meta,
        };
      } else {
        const { matched, added } = mergeImportedRows(result.rows, importModeForCsv);
        const nowStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
        setMarket((prev) => ({
          ...prev,
          lastUpdated: `GitHub CSV • ${nowStr} IST`,
          dataSource: result.url,
        }));
        return {
          count: result.rows.length,
          summary: `GitHub CSV Synced • ${result.rows.length} rows (${matched} updated, ${added} added)`,
          meta: {
            fetchedAt: `${nowStr} IST`,
            lastTradingDate: new Date().toISOString().slice(0, 10),
            stockCount: result.rows.length,
            source: 'GitHub CSV',
            sourceUrl: result.url,
          },
        };
      }
    },
    [githubUrl, mergeImportedRows]
  );

  const handleSyncNow = useCallback(async () => {
    if (isSyncingRef.current) return;
    isSyncingRef.current = true;
    setIsSyncing(true);
    setSyncHealth('syncing');
    setSyncStatus(
      syncMode === 'github' || syncMode === 'both'
        ? 'Syncing latest NSE data from GitHub...'
        : 'Syncing live NSE data...'
    );
    const nowTime = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    let updatedTotal = 0;
    let statusMessage = '';

    try {
      // 1. Primary GitHub Live File Sync (market_data.json or CSV)
      if (syncMode === 'github' || syncMode === 'both') {
        const ghRes = await syncFromGitHub();
        updatedTotal += ghRes.count;
        statusMessage = ghRes.summary;
      }

      // 2. Google Sheets Sync (if selected)
      if ((syncMode === 'sheets' || syncMode === 'both') && sheetUrl.trim()) {
        const csvUrl = normalizeGoogleSheetsCsvUrl(sheetUrl);
        const res = await fetchWithTimeout(appendCacheBuster(csvUrl), 10000);
        if (res.ok) {
          const text = await res.text();
          const { rows } = parseSmartCsv(text, 'Google Sheets');
          if (rows.length > 0) {
            const { matched, added } = mergeImportedRows(rows, 'merge');
            updatedTotal += matched + added;
            statusMessage = statusMessage
              ? `${statusMessage} + ${rows.length} Sheet rows`
              : `Google Sheets Synced • ${rows.length} rows (${nowTime})`;
          }
        }
      }

      // 3. Optional Yahoo Live Web Proxy Sync (only if explicitly chosen)
      if (syncMode === 'yahoo') {
        const batch = stocksRef.current.slice(0, 12);
        const results = await Promise.all(
          batch.map((s) => fetchYahooQuoteWithFallback(s.symbol, 4500))
        );
        const valid = results.filter(Boolean).map((q) => ({
          ...q,
          updatedAt: nowTime,
          source: 'Live Web',
        }));
        if (valid.length > 0) {
          const { matched } = mergeImportedRows(valid, 'merge');
          updatedTotal += matched;
          setMarket((prev) => ({ ...prev, lastUpdated: `Yahoo Live • ${nowTime} IST` }));
          statusMessage = `Yahoo Live Sync Complete: ${matched} tickers updated (${nowTime})`;
        }
      }

      if (updatedTotal > 0) {
        setSyncHealth('live');
        setSyncStatus(statusMessage || `Live Sync Complete: ${updatedTotal} tickers (${nowTime})`);
      } else {
        setSyncHealth('error');
        setSyncStatus('Sync returned 0 updates (existing data preserved)');
      }
    } catch (err: any) {
      setSyncHealth('error');
      setSyncStatus(`GitHub Sync Error: ${err?.message || 'Network unavailable'} (cached data shown)`);
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  }, [syncMode, sheetUrl, syncFromGitHub, mergeImportedRows]);

  // Automatic Initial Sync on Mount + Refresh when Tab Regains Focus or Wakes from Safari/iPad bfcache
  useEffect(() => {
    handleSyncNow();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') handleSyncNow();
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) handleSyncNow();
    };
    const onFocus = () => handleSyncNow();
    const onOnline = () => handleSyncNow();
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onOnline);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onOnline);
    };
  }, [handleSyncNow]);

  // Countdown Timer Effect
  useEffect(() => {
    if (!syncIntervalSec) {
      setCountdownSec(0);
      return undefined;
    }
    setCountdownSec(syncIntervalSec);
    const id = setInterval(() => {
      setCountdownSec((prev) => {
        if (prev <= 1) {
          handleSyncNow();
          return syncIntervalSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [syncIntervalSec, handleSyncNow]);

  const handleResetToGitHub = async () => {
    setGithubUrl(DEFAULT_GITHUB_DATA_URL);
    setSyncMode('github');
    isSyncingRef.current = true;
    setIsSyncing(true);
    setSyncHealth('syncing');
    setSyncStatus('Reloading latest market_data.json from GitHub...');
    try {
      const res = await syncFromGitHub(DEFAULT_GITHUB_DATA_URL, 'replace');
      setSyncHealth('live');
      setSyncStatus(res.summary);
    } catch (err: any) {
      setSyncHealth('error');
      setSyncStatus(`GitHub reload failed: ${err?.message || 'Check connection'}`);
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  };

  const handleFetchGitHubFromModal = async () => {
    isSyncingRef.current = true;
    setIsSyncing(true);
    setSyncHealth('syncing');
    setCsvImportSummary(null);
    try {
      const res = await syncFromGitHub(githubUrl, csvImportMode);
      setSyncHealth('live');
      setSyncStatus(res.summary);
      setCsvImportSummary({
        parsed: res.count,
        matched: res.count,
        added: 0,
        source: `GitHub (${res.meta?.lastTradingDate || 'Live'})`,
      });
    } catch (err: any) {
      setSyncHealth('error');
      setCsvImportSummary({
        error: `GitHub fetch failed: ${err?.message || 'Check URL and repository visibility.'}`,
      });
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  };

  // --------------------------------------------------------------------------
  // B. LIVE WEB & GITHUB SEARCH (ZERO SETUP)
  // --------------------------------------------------------------------------
  const handleFetchAndAddTicker = async (rawQuery) => {
    const sym = cleanTickerSymbol(rawQuery);
    if (!sym) return;
    setIsSearchingLive(true);

    // Check loaded GitHub feed first for instant zero-latency match
    const existing = stocksRef.current.find((s) => s.symbol === sym);
    if (existing) {
      setInspectedSymbol(existing.symbol);
      setWebSearchFeedback(
        `Found ${existing.symbol} in live GitHub feed at ₹${formatINR(existing.ltp)} (${
          existing.changePct >= 0 ? '+' : ''
        }${existing.changePct.toFixed(2)}%) — RSI ${existing.rsi.toFixed(1)}, RVOL ${existing.rvol.toFixed(2)}x`
      );
      setIsSearchingLive(false);
      return;
    }

    setWebSearchFeedback(`Fetching live NSE quote for ${sym}...`);
    const nowTime = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    const quote = await fetchYahooQuoteWithFallback(sym, 6000);
    if (quote) {
      mergeImportedRows([{ ...quote, updatedAt: nowTime, source: 'Web Search' }], 'merge');
      setInspectedSymbol(quote.symbol);
      setWebSearchFeedback(
        `Added/Updated ${quote.symbol} at ₹${formatINR(quote.ltp)} (${
          quote.changePct >= 0 ? '+' : ''
        }${quote.changePct}%)`
      );
    } else {
      setWebSearchFeedback(
        `"${sym}" is not in the current GitHub feed and public Yahoo proxy timed out. Use the instant lookup links below.`
      );
    }
    setIsSearchingLive(false);
  };

  // --------------------------------------------------------------------------
  // C. GOOGLE SHEETS & LOCAL CSV UPLOAD HANDLERS
  // --------------------------------------------------------------------------
  const handleFetchGoogleSheet = async () => {
    const csvUrl = normalizeGoogleSheetsCsvUrl(sheetUrl);
    if (!csvUrl) {
      setCsvImportSummary({ error: 'Please paste a valid Google Sheets URL first.' });
      return;
    }
    setIsSyncing(true);
    try {
      const res = await fetch(csvUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const { rows, error } = parseSmartCsv(text, 'Google Sheets');
      if (error) {
        setCsvImportSummary({ error });
      } else {
        const { matched, added } = mergeImportedRows(rows, csvImportMode);
        setCsvImportSummary({
          parsed: rows.length,
          matched,
          added,
          source: 'Google Sheets',
        });
        setSyncStatus(`Google Sheets synced: ${rows.length} rows (${matched} updated, ${added} added)`);
      }
    } catch (err) {
      setCsvImportSummary({
        error: `Fetch failed (${err.message}). Ensure the sheet is Published to Web as CSV or shared publicly.`,
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLocalCsvFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      const { rows, error } = parseSmartCsv(text, 'CSV Upload');
      if (error) {
        setCsvImportSummary({ error });
      } else {
        const { matched, added } = mergeImportedRows(rows, csvImportMode);
        setCsvImportSummary({
          parsed: rows.length,
          matched,
          added,
          source: file.name,
        });
        setSyncStatus(`CSV Imported: ${rows.length} rows from ${file.name}`);
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadSampleCsv = () => {
    const sample = [
      'Symbol,Name,Sector,LTP,% Chg,Volume,RVOL,RVOL Chg%,RSI,ATR%',
      'HCLTECH,HCL Technologies Ltd,Nifty IT,1445.50,4.85,5420000,2.40,72.5,69.1,2.4',
      'ZOMATO,Zomato Ltd,Nifty Consumer,284.60,3.12,41200000,1.95,48.0,64.2,3.6',
      'RVNL,Rail Vikas Nigam Ltd,Nifty Infra,462.30,2.75,14800000,1.76,38.4,61.8,3.9',
    ].join('\n');
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'NSE_Terminal_Sample_Upload.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // --------------------------------------------------------------------------
  // D. IMAGE UPLOAD & VAULT HANDLERS
  // --------------------------------------------------------------------------
  const handleImageFileSelected = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setUploadDraft((prev) => ({
        ...prev,
        dataUrl: String(ev.target?.result || ''),
        fileName: file.name,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveVaultImage = () => {
    if (!uploadDraft.dataUrl) return;
    const newItem = {
      id: `img_${Date.now()}`,
      ticker: cleanTickerSymbol(uploadDraft.ticker || 'NIFTY'),
      timeframe: uploadDraft.timeframe,
      setupTag: uploadDraft.setupTag,
      entry: uploadDraft.entry,
      sl: uploadDraft.sl,
      target: uploadDraft.target,
      notes: uploadDraft.notes,
      dataUrl: uploadDraft.dataUrl,
      fileName: uploadDraft.fileName || 'Chart_Screenshot.png',
      createdAt: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setVaultImages((prev) => [newItem, ...prev]);
    setUploadDraft((prev) => ({
      ...prev,
      entry: '',
      sl: '',
      target: '',
      notes: '',
      dataUrl: '',
      fileName: '',
    }));
    setShowUploadModal(false);
  };

  const handleDeleteVaultImage = (id) => {
    setVaultImages((prev) => prev.filter((img) => img.id !== id));
    if (lightboxImage?.id === id) setLightboxImage(null);
  };

  const imagesByTicker = useMemo(() => {
    const map = {};
    vaultImages.forEach((img) => {
      if (!map[img.ticker]) map[img.ticker] = [];
      map[img.ticker].push(img);
    });
    return map;
  }, [vaultImages]);

  // --------------------------------------------------------------------------
  // E. SCREENER FILTER PRESETS & SORTED DATA
  // --------------------------------------------------------------------------
  const applyPreset = (presetId) => {
    setActivePreset(presetId);
    setUniverseFilter('ALL');
    setUnder2000Only(false);
    setOrbOnly(false);
    setStrictCore4Only(false);
    setHighRvolOnly(false);

    if (presetId === 'strict4') setStrictCore4Only(true);
    else if (presetId === 'under2000') setUnder2000Only(true);
    else if (presetId === 'orb15m') setOrbOnly(true);
    else if (presetId === 'highRvol') setHighRvolOnly(true);
  };

  const filteredScreenerStocks = useMemo(() => {
    const dirMult = screenerSortDir === 'asc' ? 1 : -1;
    return stocks
      .map((s) => ({
        ...s,
        ev: evaluateStock(s),
        plan: computeTradePlan(s, capital, riskPct, mtfLeverage),
        flow: computeVolumeOrderFlow(s),
      }))
      .filter((s) => {
        if (universeFilter !== 'ALL' && s.universe !== universeFilter) return false;
        if (under2000Only && s.ltp >= 2000) return false;
        if (orbOnly && s.orb15m !== 'BREAKOUT') return false;
        if (strictCore4Only && s.ev.coreScore < 4) return false;
        if (highRvolOnly && s.rvol <= 1.5) return false;
        if (tableSearch.trim()) {
          const q = tableSearch.trim().toLowerCase();
          if (
            !s.symbol.toLowerCase().includes(q) &&
            !s.name.toLowerCase().includes(q) &&
            !s.sector.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (screenerSortBy === 'symbol') return a.symbol.localeCompare(b.symbol) * dirMult;
        if (screenerSortBy === 'coreScore') return (a.ev.coreScore - b.ev.coreScore) * dirMult;
        if (screenerSortBy === 'buyPct') return (a.flow.buyPct - b.flow.buyPct) * dirMult;
        if (screenerSortBy === 'buySellEdge')
          return (a.flow.signedEdgePct - b.flow.signedEdgePct) * dirMult;
        if (screenerSortBy === 'emaDiff') {
          const dA = (a.ema9 - a.ema21) / Math.max(a.ema21, 1);
          const dB = (b.ema9 - b.ema21) / Math.max(b.ema21, 1);
          return (dA - dB) * dirMult;
        }
        if (screenerSortBy === 'vwapSt') {
          const vA = (a.vwapAbove ? 1 : 0) + (a.supertrend === 'BULL' ? 1 : 0);
          const vB = (b.vwapAbove ? 1 : 0) + (b.supertrend === 'BULL' ? 1 : 0);
          return (vA - vB) * dirMult;
        }
        if (screenerSortBy === 'qty') return (a.plan.mtfQty - b.plan.mtfQty) * dirMult;
        return ((a[screenerSortBy] ?? 0) - (b[screenerSortBy] ?? 0)) * dirMult;
      });
  }, [
    stocks,
    capital,
    riskPct,
    mtfLeverage,
    universeFilter,
    under2000Only,
    orbOnly,
    strictCore4Only,
    highRvolOnly,
    tableSearch,
    screenerSortBy,
    screenerSortDir,
  ]);

  const inspectedStock = useMemo(() => {
    const found = stocks.find((s) => s.symbol === inspectedSymbol) || stocks[0];
    return {
      ...found,
      ev: evaluateStock(found),
      plan: computeTradePlan(found, capital, riskPct, mtfLeverage),
      flow: computeVolumeOrderFlow(found),
    };
  }, [stocks, inspectedSymbol, capital, riskPct, mtfLeverage]);

  // --------------------------------------------------------------------------
  // F. PAGE 2: SECTOR ROTATION & RRG DATA (LIVE GITHUB INDICES + CONSTITUENTS)
  // --------------------------------------------------------------------------
  const sectorRows = useMemo(() => {
    const groups = new Map();
    const baseLevels: Record<string, number> = {
      'Nifty IT': 41820.5,
      'Nifty Bank': 53140.2,
      'Nifty PSU Bank': 6845.8,
      'Nifty Defence': 7420.4,
      'Nifty Metal': 9540.6,
      'Nifty Energy': 37410.0,
      'Nifty FMCG': 56120.4,
      'Nifty Pharma': 22480.0,
      'Nifty Fin Service': 24890.5,
      'Nifty Consumer': 38110.2,
      'Nifty Infra': 8910.4,
      'Nifty Auto': 28700.0,
      'Nifty Realty': 946.5,
    };

    stocks.forEach((st) => {
      const sec = st.sector || 'Nifty 500';
      if (!groups.has(sec)) groups.set(sec, []);
      groups.get(sec).push(st);
    });

    const qOrder: Record<string, number> = { LEADING: 4, IMPROVING: 3, WEAKENING: 2, LAGGING: 1 };
    const sDir = sectorSortDir === 'asc' ? 1 : -1;
    const cDir = constSortDir === 'asc' ? 1 : -1;

    const list = Array.from(groups.entries()).map(([name, members]) => {
      const liveSec = liveSectors[name];
      const avgChg = Number(
        (members.reduce((acc, m) => acc + m.changePct, 0) / members.length).toFixed(2)
      );
      const changePct = liveSec ? liveSec.changePct : avgChg;
      const rsVsNifty = liveSec
        ? Number((liveSec.changePct - market.niftyChangePct).toFixed(2))
        : Number((avgChg - market.niftyChangePct).toFixed(2));
      const advances = members.filter((m) => m.changePct >= 0).length;
      const declines = members.length - advances;
      const avgRsi = members.reduce((acc, m) => acc + m.rsi, 0) / members.length;

      let quadrant = liveSec?.quadrant || 'WEAKENING';
      if (!liveSec?.quadrant) {
        if (rsVsNifty >= 0.8 && changePct >= 0) quadrant = 'LEADING';
        else if (rsVsNifty >= 0) quadrant = 'IMPROVING';
        else if (avgRsi >= 45) quadrant = 'WEAKENING';
        else quadrant = 'LAGGING';
      }

      const constituents = members
        .map((m) => {
          const itemRs = Number((m.changePct - market.niftyChangePct).toFixed(2));
          let tag = 'WEAKENING';
          if (itemRs >= 0.8 && m.changePct >= 0) tag = 'LEADING';
          else if (itemRs >= 0) tag = 'IMPROVING';
          else if (m.rsi >= 45) tag = 'WEAKENING';
          else tag = 'LAGGING';
          return { ...m, rsVsNifty: itemRs, tag };
        })
        .sort((a, b) => {
          if (constSortBy === 'symbol') return a.symbol.localeCompare(b.symbol) * cDir;
          if (constSortBy === 'tag') return ((qOrder[a.tag] || 0) - (qOrder[b.tag] || 0)) * cDir;
          return ((a[constSortBy] ?? 0) - (b[constSortBy] ?? 0)) * cDir;
        });

      return {
        name,
        level: liveSec?.level || baseLevels[name] || 15000,
        changePct,
        rsVsNifty,
        advances,
        declines,
        quadrant,
        constituents,
      };
    });

    return list
      .filter((sec) => quadrantFilter === 'ALL' || sec.quadrant === quadrantFilter)
      .sort((a, b) => {
        if (sectorSortBy === 'name') return a.name.localeCompare(b.name) * sDir;
        if (sectorSortBy === 'quadrant')
          return ((qOrder[a.quadrant] || 0) - (qOrder[b.quadrant] || 0)) * sDir;
        return ((a[sectorSortBy] ?? 0) - (b[sectorSortBy] ?? 0)) * sDir;
      });
  }, [
    stocks,
    liveSectors,
    market.niftyChangePct,
    quadrantFilter,
    sectorSortBy,
    sectorSortDir,
    constSortBy,
    constSortDir,
  ]);

  // --------------------------------------------------------------------------
  // G. PAGE 3: SORTED OPTION CHAIN
  // --------------------------------------------------------------------------
  const sortedOptionChain = useMemo(() => {
    const dirMult = oiSortDir === 'asc' ? 1 : -1;
    return [...optionChain].sort((a, b) => ((a[oiSortBy] ?? 0) - (b[oiSortBy] ?? 0)) * dirMult);
  }, [optionChain, oiSortBy, oiSortDir]);

  // --------------------------------------------------------------------------
  // H. PAGE 4: PARAMETER AUDIT MATRIX
  // --------------------------------------------------------------------------
  const auditedStocks = useMemo(() => {
    const dirMult = auditSortDir === 'asc' ? 1 : -1;
    return stocks
      .map((s) => ({ ...s, ev: evaluateStock(s), flow: computeVolumeOrderFlow(s) }))
      .filter((s) => {
        if (auditScoreFilter === 'core4' && s.ev.coreScore < 4) return false;
        if (auditScoreFilter === 'strong6' && s.ev.totalScore < 6) return false;
        if (auditSearch.trim()) {
          const q = auditSearch.trim().toLowerCase();
          if (
            !s.symbol.toLowerCase().includes(q) &&
            !s.sector.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (auditSortBy === 'symbol') return a.symbol.localeCompare(b.symbol) * dirMult;
        if (auditSortBy === 'totalScore') return (a.ev.totalScore - b.ev.totalScore) * dirMult;
        if (auditSortBy === 'buyPct') return (a.flow.buyPct - b.flow.buyPct) * dirMult;
        if (auditSortBy === 'buySellEdge')
          return (a.flow.signedEdgePct - b.flow.signedEdgePct) * dirMult;
        if (['core1Ema', 'core2Stoch', 'core3Supertrend', 'core4Vwap'].includes(auditSortBy)) {
          const vA = a.ev[auditSortBy] ? 1 : 0;
          const vB = b.ev[auditSortBy] ? 1 : 0;
          return (vA - vB) * dirMult;
        }
        return ((a[auditSortBy] ?? 0) - (b[auditSortBy] ?? 0)) * dirMult;
      });
  }, [stocks, auditSearch, auditScoreFilter, auditSortBy, auditSortDir]);

  // --------------------------------------------------------------------------
  // I. EXPORTS (CSV & TRADINGVIEW .TXT)
  // --------------------------------------------------------------------------
  const handleExport = (type) => {
    if (type === 'tv') {
      const content = filteredScreenerStocks.map((s) => `NSE:${s.symbol}`).join(',');
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TradingView_NSE_Watchlist_${new Date().toISOString().slice(0, 10)}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    const headers = [
      'Symbol',
      'Sector',
      'Universe',
      'LTP',
      '%Chg',
      'Volume',
      'Buy_Vol',
      'Sell_Vol',
      'Buy_Pct',
      'Sell_Pct',
      'Dominant_Side',
      'More_By_Pct',
      'RVOL',
      'RVOL_Chg%',
      'RSI',
      'ATR%',
      'Core_Score',
      'Entry',
      'SL',
      'T1',
      'T2',
      'MTF_Qty',
    ];
    const rows = filteredScreenerStocks.map((s) =>
      [
        s.symbol,
        `"${s.sector}"`,
        `"${s.universe}"`,
        s.ltp,
        s.changePct,
        s.volume,
        s.flow.buyVol,
        s.flow.sellVol,
        `${s.flow.buyPct}%`,
        `${s.flow.sellPct}%`,
        s.flow.dominantSide,
        `${s.flow.signedEdgePct >= 0 ? '+' : ''}${s.flow.signedEdgePct}%`,
        s.rvol,
        s.rvolChangePct,
        s.rsi,
        s.atrPct,
        `${s.ev.coreScore}/4`,
        s.plan.entry,
        s.plan.stopLoss,
        s.plan.target1,
        s.plan.target2,
        s.plan.mtfQty,
      ].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NSE_Screener_Export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const quadrantBadge = (q) => {
    if (q === 'LEADING') return 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300';
    if (q === 'IMPROVING') return 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300';
    if (q === 'WEAKENING') return 'bg-amber-500/15 border-amber-500/40 text-amber-300';
    return 'bg-rose-500/15 border-rose-500/40 text-rose-300';
  };

  const searchTickerClean = cleanTickerSymbol(webSearchQuery || quickSearchInput || 'SBIN');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-cyan-500/30 pb-10">
      {/* Screen-reader live region for accessible table sort announcements */}
      <div role="status" aria-live="polite" className="sr-only">
        {sortAnnouncement}
      </div>

      {/* ====================================================================
          TOP STICKY HEADER: LIVE GITHUB MARKET TICKER + AUTO-SYNC + TOOLS HUB
      ==================================================================== */}
      <header className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur border-b border-slate-800 shadow-lg">
        {/* Strip 1: Live NSE Market Ticker Bar */}
        <div className="bg-slate-900/95 border-b border-slate-800 px-3 sm:px-6 py-2">
          <div className="max-w-[1640px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <div className="flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-cyan-400" />
                <span className="font-bold text-white tracking-wide">NIFTY 50</span>
                <span className="font-mono font-bold text-white">{formatINR(market.niftySpot)}</span>
                <span
                  className={`font-mono font-semibold ${
                    market.niftyChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  ({market.niftyChangePct >= 0 ? '+' : ''}
                  {market.niftyChangePct.toFixed(2)}%)
                </span>
              </div>

              <div className="hidden sm:flex items-center gap-1.5 border-l border-slate-800 pl-3">
                <span className="text-slate-400 font-semibold">{market.secondaryIndexLabel}</span>
                <span className="font-mono font-bold text-slate-100">
                  {formatINR(market.secondaryIndexSpot)}
                </span>
                <span
                  className={`font-mono ${
                    market.secondaryIndexChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  ({market.secondaryIndexChangePct >= 0 ? '+' : ''}
                  {market.secondaryIndexChangePct.toFixed(2)}%)
                </span>
              </div>

              <div className="flex items-center gap-1.5 border-l border-slate-800 pl-3">
                {market.hasLiveVix ? (
                  <>
                    <span className="text-slate-400 font-semibold">VIX</span>
                    <span className="font-mono font-bold text-amber-300">{market.indiaVix}</span>
                    <span
                      className={`font-mono ${
                        market.indiaVixChangePct <= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      ({market.indiaVixChangePct >= 0 ? '+' : ''}
                      {market.indiaVixChangePct}%)
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-slate-400 font-semibold">BREADTH</span>
                    <span className="font-mono font-bold text-emerald-400">
                      {market.breadthAdvances}A
                    </span>
                    <span className="text-slate-600">/</span>
                    <span className="font-mono font-bold text-rose-400">
                      {market.breadthDeclines}D
                    </span>
                    <span className="hidden md:inline font-mono text-cyan-300 text-[11px]">
                      ({market.breadthPctAbove20}% &gt;20EMA)
                    </span>
                  </>
                )}
              </div>

              <div className="hidden lg:flex items-center gap-2 border-l border-slate-800 pl-3 font-mono text-[11px]">
                <span className="text-slate-400">
                  {market.miniSector1Label}:{' '}
                  <strong
                    className={
                      market.miniSector1ChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }
                  >
                    {market.miniSector1ChangePct >= 0 ? '+' : ''}
                    {market.miniSector1ChangePct.toFixed(2)}%
                  </strong>
                </span>
                <span className="text-slate-400">
                  {market.miniSector2Label}:{' '}
                  <strong
                    className={
                      market.miniSector2ChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }
                  >
                    {market.miniSector2ChangePct >= 0 ? '+' : ''}
                    {market.miniSector2ChangePct.toFixed(2)}%
                  </strong>
                </span>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-200 text-[11px] font-medium">
              <Sparkles className="w-3 h-3 text-cyan-400 shrink-0" />
              <span className="truncate max-w-[320px] sm:max-w-none">{market.contextBadge}</span>
            </div>
          </div>
        </div>

        {/* Strip 2: Terminal Title + Live GitHub Sync Strip + Quick Search + GitHub/CSV + Upload Image */}
        <div className="bg-slate-950/90 border-b border-slate-800/80 px-3 sm:px-6 py-2.5">
          <div className="max-w-[1640px] mx-auto flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    syncHealth === 'live'
                      ? 'bg-emerald-400 animate-pulse'
                      : syncHealth === 'syncing'
                      ? 'bg-cyan-400 animate-ping'
                      : 'bg-amber-400'
                  }`}
                />
                <span>NSE F&amp;O &amp; NIFTY 500 RESEARCH TERMINAL</span>
              </h1>
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                  syncHealth === 'live'
                    ? 'text-emerald-300 bg-emerald-950/50 border-emerald-500/40'
                    : syncHealth === 'syncing'
                    ? 'text-cyan-300 bg-cyan-950/50 border-cyan-500/40'
                    : 'text-amber-300 bg-amber-950/50 border-amber-500/40'
                }`}
              >
                {syncStatus}
              </span>
            </div>

            {/* Live GitHub Sync + Quick Search + Tools Buttons */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {/* Auto-Update Live Sync Strip */}
              <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg p-1">
                <select
                  value={syncMode}
                  onChange={(e) => setSyncMode(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px] font-semibold text-cyan-300 focus:outline-none"
                  title="Auto-Sync Source"
                  aria-label="Auto-Sync Source"
                >
                  <option value="github">GitHub Live Feed</option>
                  <option value="sheets">Google Sheet Auto</option>
                  <option value="yahoo">Yahoo Live Web</option>
                  <option value="both">GitHub + Sheets</option>
                </select>

                <select
                  value={syncIntervalSec}
                  onChange={(e) => setSyncIntervalSec(Number(e.target.value))}
                  className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px] font-mono text-slate-200 focus:outline-none"
                  title="Auto-Refresh Interval"
                  aria-label="Auto-Refresh Interval"
                >
                  <option value={0}>Auto: Off</option>
                  <option value={30}>30s</option>
                  <option value={60}>60s</option>
                  <option value={180}>3m</option>
                  <option value={300}>5m</option>
                </select>

                {syncIntervalSec > 0 && (
                  <span className="px-1.5 font-mono text-[11px] text-emerald-300 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {countdownSec}s
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleSyncNow}
                  disabled={isSyncing}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white font-semibold transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'Syncing' : 'Sync Now'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetToGitHub}
                  title="Reload latest market_data.json from GitHub"
                  aria-label="Reload latest data from GitHub"
                  className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Quick Live Web Search Input */}
              <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                <input
                  type="text"
                  value={quickSearchInput}
                  onChange={(e) => setQuickSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setWebSearchQuery(quickSearchInput);
                      setShowWebSearchModal(true);
                    }
                  }}
                  placeholder="Search NSE (e.g. SBIN, TCS)..."
                  aria-label="Search NSE ticker"
                  className="w-40 sm:w-48 bg-transparent px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setWebSearchQuery(quickSearchInput);
                    setShowWebSearchModal(true);
                  }}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-cyan-600 text-cyan-300 hover:text-white transition flex items-center gap-1 font-semibold"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Search</span>
                </button>
              </div>

              {/* GitHub Feed / Sheets / CSV Modal Button */}
              <button
                type="button"
                onClick={() => setShowSheetsModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-semibold transition"
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>GitHub / CSV</span>
              </button>

              {/* Upload Image Button */}
              <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 font-semibold transition"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Upload Image</span>
                {vaultImages.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-purple-500 text-white text-[10px] font-mono">
                    {vaultImages.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Strip 3: 5-Page Navigation Tabs */}
        <div className="max-w-[1640px] mx-auto px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <nav className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'screener', label: '1. F&O & Nifty 500 Screener', icon: Sparkles, color: 'cyan' },
              { id: 'sectors', label: '2. Sector Rotation & RRG', icon: PieChart, color: 'emerald' },
              { id: 'optionChain', label: '3. Nifty 50 Option Chain', icon: Crosshair, color: 'amber' },
              { id: 'audit', label: '4. Top 50 Parameter Audit', icon: ClipboardCheck, color: 'purple' },
              { id: 'vault', label: `5. Chart & Image Vault (${vaultImages.length})`, icon: ImageIcon, color: 'rose' },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activePage === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActivePage(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition ${
                    active
                      ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-200 shadow-sm'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Compact Risk & Capital Bar */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs">
            <Calculator className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-slate-400">Cap ₹</span>
            <input
              type="number"
              step={10000}
              min={10000}
              value={capital}
              onChange={(e) => setCapital(Math.max(10000, Number(e.target.value) || 0))}
              className="w-20 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 font-mono font-bold text-white"
            />
            <span className="text-slate-400">Risk %</span>
            <input
              type="number"
              step={0.25}
              min={0.25}
              max={10}
              value={riskPct}
              onChange={(e) => setRiskPct(Math.max(0.1, Number(e.target.value) || 1))}
              className="w-14 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 font-mono font-bold text-amber-300"
            />
            <select
              value={mtfLeverage}
              onChange={(e) => setMtfLeverage(Number(e.target.value))}
              className="bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 font-mono font-bold text-emerald-300"
            >
              <option value={1}>1x</option>
              <option value={2}>2x MTF</option>
              <option value={3}>3x MTF</option>
              <option value={4}>4x MTF</option>
            </select>
          </div>
        </div>
      </header>

      {/* ====================================================================
          MAIN CONTENT AREA (5 PAGES)
      ==================================================================== */}
      <main className="max-w-[1640px] mx-auto px-3 sm:px-6 py-4 space-y-4">
        {/* ==================================================================
            PAGE 1: F&O & NIFTY 500 SCREENER
        ================================================================== */}
        {activePage === 'screener' && (
          <div className="space-y-4">
            {/* Filter Presets + Controls Bar */}
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
                    <Filter className="w-3.5 h-3.5 text-cyan-400" /> Presets:
                  </span>
                  {[
                    { id: 'relaxed', label: 'Relaxed Default' },
                    { id: 'strict4', label: 'Strict All 4-Core' },
                    { id: 'under2000', label: 'Nifty 500 < ₹2,000' },
                    { id: 'orb15m', label: '15m ORB Breakouts' },
                    { id: 'highRvol', label: 'High RVOL (>1.5x)' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      onClick={() => applyPreset(p.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                        activePreset === p.id
                          ? 'bg-cyan-600 border-cyan-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {/* Exports */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleExport('tv')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-semibold transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>TV Watchlist (.txt)</span>
                  </button>
                  <button
                    onClick={() => handleExport('csv')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 text-xs font-semibold transition"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {/* Search, Universe & Compact iPad Sort Dropdown */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={tableSearch}
                      onChange={(e) => setTableSearch(e.target.value)}
                      placeholder="Filter symbol or sector..."
                      className="w-48 sm:w-60 bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-2.5 py-1.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-800">
                    {['ALL', 'NIFTY F&O', 'NIFTY 500'].map((u) => (
                      <button
                        key={u}
                        onClick={() => setUniverseFilter(u)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                          universeFilter === u
                            ? 'bg-slate-800 text-cyan-300'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Compact Sort Dropdown + Asc/Desc Toggle (iPad-friendly) */}
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 font-mono">
                    Showing <strong className="text-cyan-400">{filteredScreenerStocks.length}</strong> /{' '}
                    {stocks.length}
                  </span>
                  <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1">
                    <span className="text-slate-400">Sort:</span>
                    <select
                      value={screenerSortBy}
                      onChange={(e) => setScreenerSortBy(e.target.value)}
                      className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-slate-200 font-semibold focus:outline-none"
                    >
                      <option value="changePct">% Chg</option>
                      <option value="ltp">LTP (₹)</option>
                      <option value="volume">Volume</option>
                      <option value="buyPct">Buy Vol Share (%)</option>
                      <option value="buySellEdge">Buyer / Seller % More</option>
                      <option value="rvol">RVOL</option>
                      <option value="rvolChangePct">RVOL Chg%</option>
                      <option value="rsi">RSI (14)</option>
                      <option value="atrPct">ATR%</option>
                      <option value="coreScore">4-Core Score</option>
                      <option value="qty">Position Qty</option>
                      <option value="symbol">Symbol</option>
                    </select>
                    <button
                      onClick={() => setScreenerSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
                      className="p-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300"
                      title="Toggle Asc/Desc"
                    >
                      {screenerSortDir === 'asc' ? (
                        <ArrowUp className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Main Screener Table */}
            <section className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
              <div
                className="overflow-x-auto"
                role="region"
                aria-label="F&O and Nifty 500 Screener Table"
                tabIndex={0}
              >
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 select-none">
                      {[
                        { key: 'symbol', label: 'Symbol', align: 'left', def: 'asc' },
                        { key: 'ltp', label: 'LTP (₹)', align: 'right', def: 'desc' },
                        { key: 'changePct', label: '% Chg', align: 'right', def: 'desc' },
                        { key: 'volume', label: 'Vol', align: 'right', def: 'desc' },
                        { key: 'buyPct', label: 'Buy / Sell Vol', align: 'left', def: 'desc' },
                        { key: 'buySellEdge', label: 'Buyer / Seller %', align: 'right', def: 'desc' },
                        { key: 'rvol', label: 'RVOL', align: 'right', def: 'desc' },
                        { key: 'rvolChangePct', label: 'RVOL Chg%', align: 'right', def: 'desc' },
                        { key: 'rsi', label: 'RSI', align: 'right', def: 'desc' },
                        { key: 'atrPct', label: 'ATR%', align: 'right', def: 'desc' },
                        { key: 'emaDiff', label: 'EMA 9/21', align: 'left', def: 'desc' },
                        { key: 'stochK', label: 'Stoch (%K/%D)', align: 'left', def: 'desc' },
                        { key: 'vwapSt', label: 'VWAP & ST', align: 'left', def: 'desc' },
                        { key: 'coreScore', label: '4-Core', align: 'center', def: 'desc' },
                        { key: 'qty', label: `Qty (${mtfLeverage}x)`, align: 'right', def: 'desc' },
                      ].map((col) => (
                        <th
                          key={col.key}
                          scope="col"
                          aria-sort={
                            screenerSortBy === col.key
                              ? screenerSortDir === 'asc'
                                ? 'ascending'
                                : 'descending'
                              : undefined
                          }
                          className={`py-3 px-2.5 font-semibold whitespace-nowrap ${
                            col.align === 'right'
                              ? 'text-right'
                              : col.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                          }`}
                        >
                          <button
                            type="button"
                            aria-description="Sortable"
                            onClick={() =>
                              toggleSort(
                                col.key,
                                screenerSortBy,
                                screenerSortDir,
                                setScreenerSortBy,
                                setScreenerSortDir,
                                col.def,
                                col.label
                              )
                            }
                            className={`group inline-flex items-center gap-1 hover:text-cyan-300 transition ${
                              screenerSortBy === col.key ? 'text-cyan-300' : ''
                            }`}
                          >
                            <span>{col.label}</span>
                            {renderSortIcon(col.key, screenerSortBy, screenerSortDir)}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {filteredScreenerStocks.map((s) => {
                      const isPos = s.changePct >= 0;
                      const attachedCharts = imagesByTicker[s.symbol] || [];
                      return (
                        <tr
                          key={s.symbol}
                          onClick={() => {
                            setInspectedSymbol(s.symbol);
                            setShowInspector(true);
                          }}
                          className={`cursor-pointer transition hover:bg-slate-800/60 ${
                            s.ev.coreScore === 4 ? 'bg-emerald-950/20' : ''
                          }`}
                        >
                          <td className="py-2.5 px-2.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-sm text-cyan-300">
                                {s.symbol}
                              </span>
                              <a
                                href={getTradingViewUrl(s.symbol)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                title="Open TradingView Chart"
                                className="text-slate-400 hover:text-cyan-300"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                              {attachedCharts.length > 0 && (
                                <span
                                  title={`${attachedCharts.length} chart screenshot(s) attached`}
                                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] font-mono"
                                >
                                  <Camera className="w-2.5 h-2.5" />
                                  {attachedCharts.length}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                              <span>{s.sector}</span>
                              <span className="text-slate-600">•</span>
                              <span className="text-slate-500">{s.source}</span>
                            </div>
                          </td>

                          <td className="py-2.5 px-2.5 text-right font-mono font-bold text-white whitespace-nowrap">
                            ₹{formatINR(s.ltp)}
                          </td>

                          <td className="py-2.5 px-2.5 text-right font-mono font-bold whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded ${
                                isPos
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-rose-500/15 text-rose-300'
                              }`}
                            >
                              {isPos ? '+' : ''}
                              {s.changePct.toFixed(2)}%
                            </span>
                          </td>

                          <td className="py-2.5 px-2.5 text-right font-mono text-slate-200 whitespace-nowrap">
                            {formatVolume(s.volume)}
                          </td>

                          <td
                            className="py-2.5 px-2.5 font-mono whitespace-nowrap"
                            title={`${s.flow.method}: Buy ${formatVolume(s.flow.buyVol)} (${s.flow.buyPct}%) / Sell ${formatVolume(s.flow.sellVol)} (${s.flow.sellPct}%)`}
                          >
                            <div className="text-[11px] leading-tight space-y-0.5">
                              <div className="text-emerald-400 font-semibold">
                                B: {formatVolume(s.flow.buyVol)}
                              </div>
                              <div className="text-rose-400 font-semibold">
                                S: {formatVolume(s.flow.sellVol)}
                              </div>
                            </div>
                            <div className="mt-1 h-1.5 w-24 rounded-full bg-rose-500/40 overflow-hidden flex">
                              <div
                                className="h-full bg-emerald-400"
                                style={{ width: `${s.flow.buyPct}%` }}
                              />
                            </div>
                          </td>

                          <td className="py-2.5 px-2.5 text-right font-mono whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold border ${
                                s.flow.dominantSide === 'BUYERS'
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : s.flow.dominantSide === 'SELLERS'
                                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                  : 'bg-slate-800 border-slate-700 text-slate-300'
                              }`}
                            >
                              {s.flow.dominantSide === 'BUYERS'
                                ? `Buyers +${s.flow.absEdgePct.toFixed(1)}%`
                                : s.flow.dominantSide === 'SELLERS'
                                ? `Sellers +${s.flow.absEdgePct.toFixed(1)}%`
                                : `Balanced ${s.flow.absEdgePct.toFixed(1)}%`}
                            </span>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {s.flow.buyPct.toFixed(0)}% B / {s.flow.sellPct.toFixed(0)}% S
                            </div>
                          </td>

                          <td
                            className={`py-2.5 px-2.5 text-right font-mono font-semibold ${
                              s.rvol >= 1.5 ? 'text-emerald-400' : 'text-cyan-300'
                            }`}
                          >
                            {s.rvol.toFixed(2)}x
                          </td>

                          <td
                            className={`py-2.5 px-2.5 text-right font-mono font-semibold ${
                              s.rvolChangePct >= 0 ? 'text-emerald-300' : 'text-rose-400'
                            }`}
                          >
                            {s.rvolChangePct >= 0 ? '+' : ''}
                            {s.rvolChangePct.toFixed(1)}%
                          </td>

                          <td className="py-2.5 px-2.5 text-right font-mono text-slate-200">
                            {s.rsi.toFixed(1)}
                          </td>

                          <td className="py-2.5 px-2.5 text-right font-mono text-amber-300">
                            {s.atrPct.toFixed(1)}%
                          </td>

                          <td className="py-2.5 px-2.5 font-mono">
                            <span
                              className={`text-[11px] font-bold ${
                                s.ev.core1Ema ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {s.ev.core1Ema ? '✓ 9>21' : '✗ 9<21'}
                            </span>
                            <div className="text-[10px] text-slate-500">
                              {s.ema9}/{s.ema21}
                            </div>
                          </td>

                          <td className="py-2.5 px-2.5 font-mono">
                            <span
                              className={`text-[11px] font-bold ${
                                s.ev.core2Stoch ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {s.ev.core2Stoch ? '✓ K>D' : '✗ K<D'}
                            </span>
                            <div className="text-[10px] text-slate-500">
                              {s.stochK.toFixed(0)}/{s.stochD.toFixed(0)}
                            </div>
                          </td>

                          <td className="py-2.5 px-2.5 font-mono text-[10px]">
                            <div className={s.vwapAbove ? 'text-emerald-300' : 'text-rose-400'}>
                              {s.vwapAbove ? '✓ >VWAP' : '✗ <VWAP'}
                            </div>
                            <div
                              className={
                                s.supertrend === 'BULL' ? 'text-emerald-300' : 'text-rose-400'
                              }
                            >
                              {s.supertrend === 'BULL' ? '✓ BULL ST' : '✗ BEAR ST'}
                            </div>
                          </td>

                          <td className="py-2.5 px-2.5 text-center font-mono">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                                s.ev.coreScore === 4
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                  : s.ev.coreScore >= 2
                                  ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                                  : 'bg-slate-800 border-slate-700 text-slate-400'
                              }`}
                            >
                              {s.ev.coreScore}/4
                            </span>
                          </td>

                          <td className="py-2.5 px-2.5 text-right font-mono">
                            <div className="font-bold text-cyan-300">{s.plan.mtfQty} sh</div>
                            <div className="text-[10px] text-slate-500">
                              Cash: {s.plan.cashQty}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ==================================================================
            PAGE 2: SECTOR ROTATION & RRG
        ================================================================== */}
        {activePage === 'sectors' && (
          <div className="space-y-4">
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <Compass className="w-5 h-5 text-emerald-400" />
                  <span>Sector Rotation &amp; RRG Quadrant Matrix</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Live relative strength vs Nifty 50 ({market.niftyChangePct >= 0 ? '+' : ''}
                  {market.niftyChangePct.toFixed(2)}%). Click any sector header to sort or expand
                  constituents.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {['ALL', 'LEADING', 'IMPROVING', 'WEAKENING', 'LAGGING'].map((q) => (
                  <button
                    key={q}
                    onClick={() => setQuadrantFilter(q)}
                    className={`px-3 py-1.5 rounded-lg font-semibold border transition ${
                      quadrantFilter === q
                        ? 'bg-emerald-600 border-emerald-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </section>

            {/* 4-Quadrant RRG Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {[
                { id: 'LEADING', title: 'Leading', desc: '+RS & +Momentum', border: 'border-emerald-500/30', color: 'text-emerald-400' },
                { id: 'IMPROVING', title: 'Improving', desc: 'Outperforming on dips', border: 'border-cyan-500/30', color: 'text-cyan-400' },
                { id: 'WEAKENING', title: 'Weakening', desc: 'Momentum cooling', border: 'border-amber-500/30', color: 'text-amber-400' },
                { id: 'LAGGING', title: 'Lagging', desc: '-RS & -Momentum', border: 'border-rose-500/30', color: 'text-rose-400' },
              ].map((q) => {
                const items = sectorRows.filter((s) => s.quadrant === q.id);
                return (
                  <div
                    key={q.id}
                    className={`bg-slate-900 border ${q.border} rounded-xl p-3.5 space-y-2`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold uppercase ${q.color}`}>{q.title}</span>
                      <span className="text-[10px] text-slate-400">{q.desc}</span>
                    </div>
                    <div className="space-y-1.5">
                      {items.length === 0 ? (
                        <div className="text-xs text-slate-500 italic">No sectors in filter</div>
                      ) : (
                        items.map((sec) => (
                          <div
                            key={sec.name}
                            onClick={() => setExpandedSector(sec.name)}
                            className="cursor-pointer bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg px-2.5 py-1.5 flex items-center justify-between text-xs"
                          >
                            <span className="font-semibold text-slate-200">{sec.name}</span>
                            <span
                              className={`font-mono font-bold ${
                                sec.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {sec.changePct >= 0 ? '+' : ''}
                              {sec.changePct.toFixed(2)}%
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </section>

            {/* Ranked Sector Table with Clickable Headers & Expandable Constituents */}
            <section className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800 text-[11px] uppercase text-slate-400 select-none">
                      {[
                        { key: 'name', label: 'Sector', align: 'left', def: 'asc' },
                        { key: 'level', label: 'Index Level', align: 'right', def: 'desc' },
                        { key: 'changePct', label: '% Chg', align: 'right', def: 'desc' },
                        { key: 'rsVsNifty', label: 'RS vs Nifty', align: 'right', def: 'desc' },
                        { key: 'advances', label: 'Advances', align: 'center', def: 'desc' },
                        { key: 'quadrant', label: 'RRG Quadrant', align: 'center', def: 'desc' },
                      ].map((col) => (
                        <th
                          key={col.key}
                          className={`py-3 px-3 font-semibold ${
                            col.align === 'right'
                              ? 'text-right'
                              : col.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              toggleSort(
                                col.key,
                                sectorSortBy,
                                sectorSortDir,
                                setSectorSortBy,
                                setSectorSortDir,
                                col.def
                              )
                            }
                            className={`group inline-flex items-center gap-1 hover:text-cyan-300 transition ${
                              sectorSortBy === col.key ? 'text-cyan-300' : ''
                            }`}
                          >
                            <span>{col.label}</span>
                            {renderSortIcon(col.key, sectorSortBy, sectorSortDir)}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {sectorRows.map((sec) => {
                      const isOpen = expandedSector === sec.name;
                      return (
                        <React.Fragment key={sec.name}>
                          <tr
                            onClick={() => setExpandedSector(isOpen ? '' : sec.name)}
                            className="cursor-pointer hover:bg-slate-800/60 transition"
                          >
                            <td className="py-3 px-3 font-bold text-white flex items-center gap-2">
                              {isOpen ? (
                                <ChevronDown className="w-4 h-4 text-cyan-400" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-slate-500" />
                              )}
                              <span>{sec.name}</span>
                              <span className="text-[10px] text-slate-500 font-normal">
                                ({sec.constituents.length} stocks)
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-slate-200">
                              {formatINR(sec.level)}
                            </td>
                            <td
                              className={`py-3 px-3 text-right font-mono font-bold ${
                                sec.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {sec.changePct >= 0 ? '+' : ''}
                              {sec.changePct.toFixed(2)}%
                            </td>
                            <td
                              className={`py-3 px-3 text-right font-mono font-semibold ${
                                sec.rsVsNifty >= 0 ? 'text-cyan-300' : 'text-rose-400'
                              }`}
                            >
                              {sec.rsVsNifty >= 0 ? '+' : ''}
                              {sec.rsVsNifty.toFixed(2)}%
                            </td>
                            <td className="py-3 px-3 text-center font-mono">
                              <span className="text-emerald-400">{sec.advances}A</span> /{' '}
                              <span className="text-rose-400">{sec.declines}D</span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${quadrantBadge(
                                  sec.quadrant
                                )}`}
                              >
                                {sec.quadrant}
                              </span>
                            </td>
                          </tr>

                          {isOpen && (
                            <tr className="bg-slate-950/80">
                              <td colSpan={6} className="p-3">
                                <div className="overflow-x-auto border border-slate-800 rounded-lg">
                                  <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                      <tr className="bg-slate-900 border-b border-slate-800 text-[10px] uppercase text-slate-400 select-none">
                                        {[
                                          { key: 'symbol', label: 'Stock', align: 'left', def: 'asc' },
                                          { key: 'ltp', label: 'LTP', align: 'right', def: 'desc' },
                                          { key: 'changePct', label: 'Day % Chg', align: 'right', def: 'desc' },
                                          { key: 'rvol', label: 'RVOL', align: 'right', def: 'desc' },
                                          { key: 'rsVsNifty', label: 'RS vs Nifty 50', align: 'right', def: 'desc' },
                                          { key: 'tag', label: 'RRG Tag', align: 'center', def: 'desc' },
                                        ].map((c) => (
                                          <th
                                            key={c.key}
                                            className={`py-2 px-3 font-semibold ${
                                              c.align === 'right'
                                                ? 'text-right'
                                                : c.align === 'center'
                                                ? 'text-center'
                                                : 'text-left'
                                            }`}
                                          >
                                            <button
                                              type="button"
                                              onClick={() =>
                                                toggleSort(
                                                  c.key,
                                                  constSortBy,
                                                  constSortDir,
                                                  setConstSortBy,
                                                  setConstSortDir,
                                                  c.def
                                                )
                                              }
                                              className={`group inline-flex items-center gap-1 hover:text-cyan-300 ${
                                                constSortBy === c.key ? 'text-cyan-300' : ''
                                              }`}
                                            >
                                              <span>{c.label}</span>
                                              {renderSortIcon(c.key, constSortBy, constSortDir)}
                                            </button>
                                          </th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/70">
                                      {sec.constituents.map((item) => (
                                        <tr key={item.symbol} className="hover:bg-slate-900/70">
                                          <td className="py-2 px-3 font-mono font-bold text-cyan-300">
                                            <a
                                              href={getTradingViewUrl(item.symbol)}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="inline-flex items-center gap-1 hover:underline"
                                            >
                                              <span>{item.symbol}</span>
                                              <ExternalLink className="w-3 h-3" />
                                            </a>
                                          </td>
                                          <td className="py-2 px-3 text-right font-mono text-white">
                                            ₹{formatINR(item.ltp)}
                                          </td>
                                          <td
                                            className={`py-2 px-3 text-right font-mono font-bold ${
                                              item.changePct >= 0
                                                ? 'text-emerald-400'
                                                : 'text-rose-400'
                                            }`}
                                          >
                                            {item.changePct >= 0 ? '+' : ''}
                                            {item.changePct.toFixed(2)}%
                                          </td>
                                          <td className="py-2 px-3 text-right font-mono text-cyan-300">
                                            {item.rvol.toFixed(2)}x
                                          </td>
                                          <td
                                            className={`py-2 px-3 text-right font-mono ${
                                              item.rsVsNifty >= 0
                                                ? 'text-emerald-300'
                                                : 'text-rose-400'
                                            }`}
                                          >
                                            {item.rsVsNifty >= 0 ? '+' : ''}
                                            {item.rsVsNifty.toFixed(2)}%
                                          </td>
                                          <td className="py-2 px-3 text-center">
                                            <span
                                              className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${quadrantBadge(
                                                item.tag
                                              )}`}
                                            >
                                              {item.tag}
                                            </span>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ==================================================================
            PAGE 3: NIFTY 50 OPTION CHAIN
        ================================================================== */}
        {activePage === 'optionChain' && (
          <div className="space-y-4">
            <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5">
                <div className="text-[11px] text-slate-400 uppercase font-semibold">
                  Nifty 50 Spot
                </div>
                <div className="text-lg font-mono font-bold text-white mt-1">
                  {formatINR(market.niftySpot)}
                </div>
                <div
                  className={`text-xs font-mono ${
                    market.niftyChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {market.niftyChangePct >= 0 ? '+' : ''}
                  {market.niftyChangePct.toFixed(2)}% ({market.breadthRegime})
                </div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5">
                <div className="text-[11px] text-slate-400 uppercase font-semibold">
                  Weekly Max Pain
                </div>
                <div className="text-lg font-mono font-bold text-amber-300 mt-1">
                  {market.maxPain.toLocaleString('en-IN')}
                </div>
                <div className="text-xs text-slate-400">Expiry: {market.weeklyExpiry}</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5">
                <div className="text-[11px] text-slate-400 uppercase font-semibold">
                  Put-Call Ratio (PCR)
                </div>
                <div className="text-lg font-mono font-bold text-emerald-300 mt-1">
                  {market.pcrWeekly.toFixed(2)}
                </div>
                <div className="text-xs text-slate-400">{market.pcrLabel}</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5">
                <div className="text-[11px] text-slate-400 uppercase font-semibold">
                  Key Levels
                </div>
                <div className="text-xs font-mono mt-1.5 space-y-0.5">
                  <div className="text-emerald-300">Support: {market.supportRange}</div>
                  <div className="text-rose-300">Resistance: {market.resistanceRange}</div>
                </div>
              </div>
            </section>

            <section className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-amber-400" />
                  <span>
                    Nifty 50 Weekly Option Chain ({market.atmStrike.toLocaleString('en-IN')} ATM)
                  </span>
                </h3>
                <span className="text-xs text-slate-400">
                  {market.optionChainIsLive
                    ? 'Live GitHub Option Chain'
                    : 'Modeled around live GitHub Nifty Spot'}{' '}
                  • Click any column header to sort
                </span>
              </div>
              <div
                className="overflow-x-auto"
                role="region"
                aria-label="Nifty 50 Option Chain Table"
                tabIndex={0}
              >
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800 text-[11px] uppercase text-slate-400 select-none">
                      <th scope="col" className="py-3 px-3 text-right">Call IV</th>
                      <th
                        scope="col"
                        aria-sort={
                          oiSortBy === 'callChgPct'
                            ? oiSortDir === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : undefined
                        }
                        className="py-3 px-3 text-right"
                      >
                        <button
                          type="button"
                          aria-description="Sortable"
                          onClick={() =>
                            toggleSort(
                              'callChgPct',
                              oiSortBy,
                              oiSortDir,
                              setOiSortBy,
                              setOiSortDir,
                              'desc',
                              'Call Chg OI (%)'
                            )
                          }
                          className={`group inline-flex items-center gap-1 hover:text-cyan-300 ${
                            oiSortBy === 'callChgPct' ? 'text-cyan-300' : ''
                          }`}
                        >
                          <span>Call Chg OI (%)</span>
                          {renderSortIcon('callChgPct', oiSortBy, oiSortDir)}
                        </button>
                      </th>
                      <th
                        scope="col"
                        aria-sort={
                          oiSortBy === 'callOiCr'
                            ? oiSortDir === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : undefined
                        }
                        className="py-3 px-3 text-right"
                      >
                        <button
                          type="button"
                          aria-description="Sortable"
                          onClick={() =>
                            toggleSort(
                              'callOiCr',
                              oiSortBy,
                              oiSortDir,
                              setOiSortBy,
                              setOiSortDir,
                              'desc',
                              'Call OI (Cr)'
                            )
                          }
                          className={`group inline-flex items-center gap-1 hover:text-cyan-300 ${
                            oiSortBy === 'callOiCr' ? 'text-cyan-300' : ''
                          }`}
                        >
                          <span>Call OI (Cr)</span>
                          {renderSortIcon('callOiCr', oiSortBy, oiSortDir)}
                        </button>
                      </th>
                      <th
                        scope="col"
                        aria-sort={
                          oiSortBy === 'strike'
                            ? oiSortDir === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : undefined
                        }
                        className="py-3 px-3 text-center"
                      >
                        <button
                          type="button"
                          aria-description="Sortable"
                          onClick={() =>
                            toggleSort(
                              'strike',
                              oiSortBy,
                              oiSortDir,
                              setOiSortBy,
                              setOiSortDir,
                              'asc',
                              'Strike'
                            )
                          }
                          className={`group inline-flex items-center gap-1 hover:text-cyan-300 ${
                            oiSortBy === 'strike' ? 'text-cyan-300' : ''
                          }`}
                        >
                          <span>Strike</span>
                          {renderSortIcon('strike', oiSortBy, oiSortDir)}
                        </button>
                      </th>
                      <th
                        scope="col"
                        aria-sort={
                          oiSortBy === 'putOiCr'
                            ? oiSortDir === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : undefined
                        }
                        className="py-3 px-3 text-left"
                      >
                        <button
                          type="button"
                          aria-description="Sortable"
                          onClick={() =>
                            toggleSort(
                              'putOiCr',
                              oiSortBy,
                              oiSortDir,
                              setOiSortBy,
                              setOiSortDir,
                              'desc',
                              'Put OI (Cr)'
                            )
                          }
                          className={`group inline-flex items-center gap-1 hover:text-cyan-300 ${
                            oiSortBy === 'putOiCr' ? 'text-cyan-300' : ''
                          }`}
                        >
                          <span>Put OI (Cr)</span>
                          {renderSortIcon('putOiCr', oiSortBy, oiSortDir)}
                        </button>
                      </th>
                      <th
                        scope="col"
                        aria-sort={
                          oiSortBy === 'putChgPct'
                            ? oiSortDir === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : undefined
                        }
                        className="py-3 px-3 text-left"
                      >
                        <button
                          type="button"
                          aria-description="Sortable"
                          onClick={() =>
                            toggleSort(
                              'putChgPct',
                              oiSortBy,
                              oiSortDir,
                              setOiSortBy,
                              setOiSortDir,
                              'desc',
                              'Put Chg OI (%)'
                            )
                          }
                          className={`group inline-flex items-center gap-1 hover:text-cyan-300 ${
                            oiSortBy === 'putChgPct' ? 'text-cyan-300' : ''
                          }`}
                        >
                          <span>Put Chg OI (%)</span>
                          {renderSortIcon('putChgPct', oiSortBy, oiSortDir)}
                        </button>
                      </th>
                      <th scope="col" className="py-3 px-3 text-left">Put IV</th>
                      <th scope="col" className="py-3 px-3">Zone / Structure</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 font-mono">
                    {sortedOptionChain.map((row) => {
                      const isAtm = row.strike === market.atmStrike;
                      return (
                        <tr
                          key={row.strike}
                          className={isAtm ? 'bg-cyan-500/10' : 'hover:bg-slate-800/50'}
                        >
                          <td className="py-2.5 px-3 text-right text-slate-400">
                            {row.callIv.toFixed(1)}%
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-semibold ${
                              row.callChgPct >= 0 ? 'text-rose-300' : 'text-emerald-300'
                            }`}
                          >
                            {row.callChgPct >= 0 ? '+' : ''}
                            {row.callChgPct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-white">
                            {row.callOiCr.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded font-bold ${
                                isAtm
                                  ? 'bg-cyan-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-100'
                              }`}
                            >
                              {row.strike}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-left font-bold text-white">
                            {row.putOiCr.toFixed(2)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-left font-semibold ${
                              row.putChgPct >= 0 ? 'text-emerald-300' : 'text-amber-300'
                            }`}
                          >
                            {row.putChgPct >= 0 ? '+' : ''}
                            {row.putChgPct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-left text-slate-400">
                            {row.putIv.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 font-sans text-slate-300">{row.zone}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ==================================================================
            PAGE 4: TOP 50 PARAMETER AUDIT
        ================================================================== */}
        {activePage === 'audit' && (
          <div className="space-y-4">
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5 text-purple-400" />
                  <span>Top 50 Parameter Audit Matrix (4 Core + 4 Base Rules)</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Click any column header to rank stocks by Core Momentum rules, RVOL Chg%, or
                  Total Score.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Search stock..."
                  className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-slate-200 focus:outline-none focus:border-purple-500"
                />
                <select
                  value={auditScoreFilter}
                  onChange={(e) => setAuditScoreFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 font-semibold"
                >
                  <option value="all">All Scores ({auditedStocks.length})</option>
                  <option value="core4">4/4 Core Only</option>
                  <option value="strong6">6+/8 Total Score</option>
                </select>
              </div>
            </section>

            <section className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div
                className="overflow-x-auto"
                role="region"
                aria-label="Top 50 Parameter Audit Matrix Table"
                tabIndex={0}
              >
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800 text-[10px] uppercase text-slate-400 select-none">
                      {[
                        { key: 'symbol', label: 'Stock', align: 'left', def: 'asc' },
                        { key: 'ltp', label: 'LTP', align: 'right', def: 'desc' },
                        { key: 'changePct', label: '% Chg', align: 'right', def: 'desc' },
                        { key: 'volume', label: 'Vol', align: 'right', def: 'desc' },
                        { key: 'buyPct', label: 'Buy / Sell Vol', align: 'left', def: 'desc' },
                        { key: 'buySellEdge', label: 'Buyer / Seller %', align: 'right', def: 'desc' },
                        { key: 'rvol', label: 'RVOL', align: 'right', def: 'desc' },
                        { key: 'rvolChangePct', label: 'RVOL Chg%', align: 'right', def: 'desc' },
                        { key: 'rsi', label: 'RSI', align: 'right', def: 'desc' },
                        { key: 'atrPct', label: 'ATR%', align: 'right', def: 'desc' },
                        { key: 'core1Ema', label: 'Core 1 (EMA)', align: 'center', def: 'desc' },
                        { key: 'core2Stoch', label: 'Core 2 (Stoch)', align: 'center', def: 'desc' },
                        { key: 'core3Supertrend', label: 'Core 3 (ST)', align: 'center', def: 'desc' },
                        { key: 'core4Vwap', label: 'Core 4 (VWAP)', align: 'center', def: 'desc' },
                        { key: 'totalScore', label: 'Total Score', align: 'center', def: 'desc' },
                      ].map((col) => (
                        <th
                          key={col.key}
                          scope="col"
                          aria-sort={
                            auditSortBy === col.key
                              ? auditSortDir === 'asc'
                                ? 'ascending'
                                : 'descending'
                              : undefined
                          }
                          className={`py-3 px-2.5 font-semibold whitespace-nowrap ${
                            col.align === 'right'
                              ? 'text-right'
                              : col.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                          }`}
                        >
                          <button
                            type="button"
                            aria-description="Sortable"
                            onClick={() =>
                              toggleSort(
                                col.key,
                                auditSortBy,
                                auditSortDir,
                                setAuditSortBy,
                                setAuditSortDir,
                                col.def,
                                col.label
                              )
                            }
                            className={`group inline-flex items-center gap-1 hover:text-cyan-300 ${
                              auditSortBy === col.key ? 'text-cyan-300' : ''
                            }`}
                          >
                            <span>{col.label}</span>
                            {renderSortIcon(col.key, auditSortBy, auditSortDir)}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {auditedStocks.map((s) => {
                      const passPill = (ok) => (
                        <span
                          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            ok
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {ok ? <Check className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {ok ? 'PASS' : 'MISS'}
                        </span>
                      );
                      return (
                        <tr key={s.symbol} className="hover:bg-slate-800/50">
                          <td className="py-2.5 px-2.5 font-mono font-bold text-cyan-300 whitespace-nowrap">
                            {s.symbol}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono text-white whitespace-nowrap">
                            ₹{formatINR(s.ltp)}
                          </td>
                          <td
                            className={`py-2.5 px-2.5 text-right font-mono font-bold whitespace-nowrap ${
                              s.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {s.changePct >= 0 ? '+' : ''}
                            {s.changePct.toFixed(2)}%
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono text-slate-300 whitespace-nowrap">
                            {formatVolume(s.volume)}
                          </td>
                          <td
                            className="py-2.5 px-2.5 font-mono whitespace-nowrap"
                            title={`${s.flow.method}: Buy ${formatVolume(s.flow.buyVol)} (${s.flow.buyPct}%) / Sell ${formatVolume(s.flow.sellVol)} (${s.flow.sellPct}%)`}
                          >
                            <div className="text-[11px] leading-tight space-y-0.5">
                              <div className="text-emerald-400 font-semibold">
                                B: {formatVolume(s.flow.buyVol)}
                              </div>
                              <div className="text-rose-400 font-semibold">
                                S: {formatVolume(s.flow.sellVol)}
                              </div>
                            </div>
                            <div className="mt-1 h-1.5 w-20 rounded-full bg-rose-500/40 overflow-hidden flex">
                              <div
                                className="h-full bg-emerald-400"
                                style={{ width: `${s.flow.buyPct}%` }}
                              />
                            </div>
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                                s.flow.dominantSide === 'BUYERS'
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : s.flow.dominantSide === 'SELLERS'
                                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                  : 'bg-slate-800 border-slate-700 text-slate-300'
                              }`}
                            >
                              {s.flow.dominantSide === 'BUYERS'
                                ? `Buyers +${s.flow.absEdgePct.toFixed(1)}%`
                                : s.flow.dominantSide === 'SELLERS'
                                ? `Sellers +${s.flow.absEdgePct.toFixed(1)}%`
                                : `Balanced ${s.flow.absEdgePct.toFixed(1)}%`}
                            </span>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {s.flow.buyPct.toFixed(0)}% B / {s.flow.sellPct.toFixed(0)}% S
                            </div>
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono text-cyan-300">
                            {s.rvol.toFixed(2)}x
                          </td>
                          <td
                            className={`py-2.5 px-2.5 text-right font-mono ${
                              s.rvolChangePct >= 0 ? 'text-emerald-300' : 'text-rose-400'
                            }`}
                          >
                            {s.rvolChangePct >= 0 ? '+' : ''}
                            {s.rvolChangePct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono text-slate-200">
                            {s.rsi.toFixed(1)}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono text-amber-300">
                            {s.atrPct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-2.5 text-center">{passPill(s.ev.core1Ema)}</td>
                          <td className="py-2.5 px-2.5 text-center">{passPill(s.ev.core2Stoch)}</td>
                          <td className="py-2.5 px-2.5 text-center">
                            {passPill(s.ev.core3Supertrend)}
                          </td>
                          <td className="py-2.5 px-2.5 text-center">{passPill(s.ev.core4Vwap)}</td>
                          <td className="py-2.5 px-2.5 text-center font-mono">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                                s.ev.totalScore === 8
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                  : s.ev.totalScore >= 6
                                  ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                                  : 'bg-slate-800 border-slate-700 text-slate-400'
                              }`}
                            >
                              {s.ev.totalScore}/8
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ==================================================================
            PAGE 5: CHART & IMAGE VAULT
        ================================================================== */}
        {activePage === 'vault' && (
          <div className="space-y-4">
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-purple-400" />
                  <span>Chart &amp; Screenshot Vault</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Upload chart screenshots or broker positions (drag-and-drop, iPad Photo Library,
                  or Ctrl+V / Cmd+V paste). Tagged charts automatically appear in Screener rows.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={vaultFilterTicker}
                  onChange={(e) => setVaultFilterTicker(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 font-mono"
                >
                  <option value="ALL">All Tickers ({vaultImages.length})</option>
                  {Array.from(new Set(vaultImages.map((i) => i.ticker))).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setShowUploadModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Upload Chart Image</span>
                </button>
              </div>
            </section>

            {vaultImages.length === 0 ? (
              <div
                onClick={() => setShowUploadModal(true)}
                className="cursor-pointer bg-slate-900/60 border-2 border-dashed border-slate-700 hover:border-purple-500/60 rounded-xl p-12 text-center space-y-2 transition"
              >
                <Upload className="w-8 h-8 text-purple-400 mx-auto" />
                <div className="text-sm font-bold text-white">
                  No chart screenshots uploaded yet
                </div>
                <p className="text-xs text-slate-400">
                  Click here to upload PNG/JPG/WEBP screenshots, or press Ctrl+V / Cmd+V to paste
                  directly from your clipboard.
                </p>
              </div>
            ) : (
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {vaultImages
                  .filter((img) => vaultFilterTicker === 'ALL' || img.ticker === vaultFilterTicker)
                  .map((img) => (
                    <div
                      key={img.id}
                      className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between"
                    >
                      <div
                        onClick={() => {
                          setLightboxImage(img);
                          setLightboxZoom(1);
                        }}
                        className="relative h-44 bg-slate-950 cursor-pointer group overflow-hidden"
                      >
                        <img
                          src={img.dataUrl}
                          alt={img.ticker}
                          className="w-full h-full object-cover group-hover:scale-105 transition"
                        />
                        <div className="absolute top-2 left-2 flex items-center gap-1">
                          <span className="px-2 py-0.5 rounded bg-slate-950/90 border border-cyan-500/40 text-cyan-300 font-mono font-bold text-xs">
                            {img.ticker}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-950/90 border border-slate-700 text-slate-200 text-[10px]">
                            {img.timeframe}
                          </span>
                        </div>
                        <div className="absolute bottom-2 right-2 p-1.5 rounded bg-slate-950/80 text-white opacity-0 group-hover:opacity-100 transition">
                          <Maximize2 className="w-3.5 h-3.5" />
                        </div>
                      </div>

                      <div className="p-3 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 font-semibold text-[10px]">
                            {img.setupTag}
                          </span>
                          <span className="text-[10px] text-slate-500">{img.createdAt}</span>
                        </div>
                        {(img.entry || img.sl || img.target) && (
                          <div className="grid grid-cols-3 gap-1 font-mono text-[10px] bg-slate-950 p-1.5 rounded border border-slate-800">
                            <div>E: {img.entry || '—'}</div>
                            <div className="text-rose-400">SL: {img.sl || '—'}</div>
                            <div className="text-emerald-400">T: {img.target || '—'}</div>
                          </div>
                        )}
                        {img.notes && (
                          <p className="text-slate-300 text-[11px] line-clamp-2">{img.notes}</p>
                        )}
                        <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                          <button
                            onClick={() => {
                              setLightboxImage(img);
                              setLightboxZoom(1);
                            }}
                            className="text-cyan-400 hover:text-cyan-300 font-semibold"
                          >
                            View Fullscreen
                          </button>
                          <button
                            onClick={() => handleDeleteVaultImage(img.id)}
                            className="text-rose-400 hover:text-rose-300 p-1"
                            title="Delete Image"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </section>
            )}
          </div>
        )}
      </main>

      {/* ====================================================================
          SLIDE-OVER INSPECTOR DRAWER (TRADE PLAN, MTF QTY & ATTACHED CHARTS)
      ==================================================================== */}
      {showInspector && inspectedStock && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/60 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowInspector(false);
          }}
        >
          <div className="w-full max-w-md bg-slate-900 border-l border-slate-800 h-full overflow-y-auto p-5 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-mono font-extrabold text-cyan-300">
                    {inspectedStock.symbol}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
                      inspectedStock.changePct >= 0
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    ₹{formatINR(inspectedStock.ltp)} ({inspectedStock.changePct >= 0 ? '+' : ''}
                    {inspectedStock.changePct.toFixed(2)}%)
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {inspectedStock.name} • {inspectedStock.sector}
                </p>
              </div>
              <button
                onClick={() => setShowInspector(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* ATR Trade Plan */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-slate-400">
                  ATR Trade Plan ({inspectedStock.plan.direction})
                </span>
                <a
                  href={getTradingViewUrl(inspectedStock.symbol)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-400 hover:underline inline-flex items-center gap-1 font-semibold"
                >
                  <span>TradingView Chart</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                  <div className="text-slate-400 font-sans text-[10px]">Entry</div>
                  <div className="text-sm font-bold text-white">
                    ₹{formatINR(inspectedStock.plan.entry)}
                  </div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                  <div className="text-slate-400 font-sans text-[10px]">Stop-Loss (ATR)</div>
                  <div className="text-sm font-bold text-rose-400">
                    ₹{formatINR(inspectedStock.plan.stopLoss)}
                  </div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                  <div className="text-slate-400 font-sans text-[10px]">Target 1 (1:2)</div>
                  <div className="text-sm font-bold text-emerald-400">
                    ₹{formatINR(inspectedStock.plan.target1)}
                  </div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
                  <div className="text-slate-400 font-sans text-[10px]">Target 2 (1:3)</div>
                  <div className="text-sm font-bold text-emerald-300">
                    ₹{formatINR(inspectedStock.plan.target2)}
                  </div>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Max Risk ({riskPct}% of ₹{capital.toLocaleString('en-IN')}):</span>
                  <span className="font-mono font-bold text-amber-300">
                    ₹{inspectedStock.plan.maxRiskRupees.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Cash Position Qty:</span>
                  <span className="font-mono font-bold text-white">
                    {inspectedStock.plan.cashQty} shares
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">{mtfLeverage}x MTF Qty:</span>
                  <span className="font-mono font-bold text-cyan-300">
                    {inspectedStock.plan.mtfQty} shares (Margin ₹
                    {inspectedStock.plan.mtfMargin.toLocaleString('en-IN')})
                  </span>
                </div>
              </div>
            </div>

            {/* Buy / Sell Volume Split & Buyer/Seller Dominance */}
            <div className="space-y-2.5 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-slate-400">
                  Buy / Sell Volume Split
                </span>
                <span className="text-[10px] font-mono text-slate-500">
                  {inspectedStock.flow.method}
                </span>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2.5 text-xs font-mono">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="text-[10px] font-sans text-slate-400">Buy Volume</div>
                    <div className="text-sm font-bold text-emerald-400">
                      {formatVolume(inspectedStock.flow.buyVol)}{' '}
                      <span className="text-[11px] font-normal">
                        ({inspectedStock.flow.buyPct.toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-sans text-slate-400">Sell Volume</div>
                    <div className="text-sm font-bold text-rose-400">
                      {formatVolume(inspectedStock.flow.sellVol)}{' '}
                      <span className="text-[11px] font-normal">
                        ({inspectedStock.flow.sellPct.toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="h-2 w-full rounded-full bg-rose-500/40 overflow-hidden flex">
                  <div
                    className="h-full bg-emerald-400"
                    style={{ width: `${inspectedStock.flow.buyPct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                  <span className="font-sans text-slate-400">Net Dominance:</span>
                  <span
                    className={`font-bold ${
                      inspectedStock.flow.dominantSide === 'BUYERS'
                        ? 'text-emerald-300'
                        : inspectedStock.flow.dominantSide === 'SELLERS'
                        ? 'text-rose-300'
                        : 'text-slate-300'
                    }`}
                  >
                    {inspectedStock.flow.dominantSide === 'BUYERS'
                      ? `Buyers +${inspectedStock.flow.absEdgePct.toFixed(1)}% (${inspectedStock.flow.dominantRatio}x)`
                      : inspectedStock.flow.dominantSide === 'SELLERS'
                      ? `Sellers +${inspectedStock.flow.absEdgePct.toFixed(1)}% (${inspectedStock.flow.dominantRatio}x)`
                      : `Balanced (${inspectedStock.flow.absEdgePct.toFixed(1)}%)`}
                  </span>
                </div>
              </div>
            </div>

            {/* Attached Chart Screenshots */}
            <div className="space-y-2.5 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Attached Chart Screenshots ({(imagesByTicker[inspectedStock.symbol] || []).length})
                </span>
                <button
                  onClick={() => {
                    setUploadDraft((prev) => ({ ...prev, ticker: inspectedStock.symbol }));
                    setShowUploadModal(true);
                  }}
                  className="text-xs text-purple-300 hover:text-purple-200 font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Attach Image</span>
                </button>
              </div>

              {(imagesByTicker[inspectedStock.symbol] || []).length === 0 ? (
                <div className="text-xs text-slate-500 bg-slate-950 border border-slate-800 rounded-lg p-3">
                  No chart screenshots attached to {inspectedStock.symbol} yet.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {(imagesByTicker[inspectedStock.symbol] || []).map((img) => (
                    <div
                      key={img.id}
                      onClick={() => {
                        setLightboxImage(img);
                        setLightboxZoom(1);
                      }}
                      className="cursor-pointer bg-slate-950 border border-slate-800 rounded-lg overflow-hidden"
                    >
                      <img src={img.dataUrl} alt={img.ticker} className="w-full h-24 object-cover" />
                      <div className="p-1.5 text-[10px] text-slate-300 flex justify-between">
                        <span>{img.timeframe}</span>
                        <span className="text-purple-300">{img.setupTag}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 1: LIVE WEB SEARCH (ZERO SETUP)
      ==================================================================== */}
      {showWebSearchModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowWebSearchModal(false);
          }}
        >
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Globe className="w-5 h-5 text-cyan-400" />
                <span>Live Web Search (Zero Setup)</span>
              </h3>
              <button
                onClick={() => setShowWebSearchModal(false)}
                className="p-1 rounded bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={webSearchQuery}
                  onChange={(e) => setWebSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleFetchAndAddTicker(webSearchQuery);
                  }}
                  placeholder="Enter any NSE ticker (e.g. ZOMATO, TATAMOTORS, RVNL)..."
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
                <button
                  onClick={() => handleFetchAndAddTicker(webSearchQuery)}
                  disabled={isSearchingLive}
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white text-xs font-bold whitespace-nowrap"
                >
                  {isSearchingLive ? 'Fetching...' : 'Fetch Live & Add'}
                </button>
              </div>

              {webSearchFeedback && (
                <div className="text-xs bg-slate-950 border border-cyan-500/30 text-cyan-200 rounded-lg p-2.5">
                  {webSearchFeedback}
                </div>
              )}

              <div className="space-y-2 pt-1">
                <div className="text-[11px] uppercase font-bold text-slate-400">
                  Instant Zero-Setup Web Lookup for{' '}
                  <span className="text-cyan-300 font-mono">{searchTickerClean}</span>:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {[
                    {
                      label: 'TradingView Chart',
                      url: getTradingViewUrl(searchTickerClean),
                    },
                    {
                      label: 'NSE India Quote',
                      url: `https://www.nseindia.com/get-quotes/equity?symbol=${encodeURIComponent(
                        searchTickerClean
                      )}`,
                    },
                    {
                      label: 'Screener.in',
                      url: `https://www.screener.in/company/${encodeURIComponent(
                        searchTickerClean
                      )}/consolidated/`,
                    },
                    {
                      label: 'Trendlyne',
                      url: `https://trendlyne.com/equity/${encodeURIComponent(searchTickerClean)}/`,
                    },
                    {
                      label: 'Google Finance',
                      url: `https://www.google.com/finance/quote/${encodeURIComponent(
                        searchTickerClean
                      )}:NSE`,
                    },
                    {
                      label: 'Google News',
                      url: `https://www.google.com/search?q=${encodeURIComponent(
                        searchTickerClean + ' NSE stock news'
                      )}&tbm=nws`,
                    },
                  ].map((link) => (
                    <a
                      key={link.label}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 font-semibold transition"
                    >
                      <span>{link.label}</span>
                      <ExternalLink className="w-3 h-3 text-cyan-400" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 2: GITHUB LIVE DATA FEED, GOOGLE SHEETS & LOCAL CSV UPLOAD
      ==================================================================== */}
      {showSheetsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSheetsModal(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="data-feed-modal-title"
            className="w-full max-w-xl bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3
                id="data-feed-modal-title"
                className="text-base font-bold text-white flex items-center gap-2"
              >
                <GitBranch className="w-5 h-5 text-cyan-400" />
                <span>GitHub Live Data Feed, Sheets &amp; CSV Sync</span>
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowSheetsModal(false)}
                className="p-1 rounded bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1. Primary GitHub Live File Sync (JSON or CSV) */}
            <div className="space-y-2.5 bg-cyan-950/20 border border-cyan-500/40 rounded-xl p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                  <Database className="w-4 h-4" />
                  <span>1. GitHub Live File URL (market_data.json or GitHub .CSV)</span>
                </div>
                <a
                  href={GITHUB_SOURCE_BLOB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-cyan-400 hover:underline inline-flex items-center gap-1 font-mono"
                >
                  <span>View on GitHub</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder={DEFAULT_GITHUB_DATA_URL}
                aria-label="GitHub raw or blob data file URL"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
              />

              <p className="text-[11px] text-slate-400">
                Supports <span className="font-mono text-slate-300">raw.githubusercontent.com</span>,{' '}
                <span className="font-mono text-slate-300">github.com/.../blob/...</span> (auto-converted),
                or GitHub Pages URLs for both <strong className="text-slate-200">JSON</strong> and{' '}
                <strong className="text-slate-200">CSV</strong> files.
              </p>

              {githubMeta && (
                <div className="bg-slate-950/90 border border-emerald-500/30 rounded-lg px-3 py-2 text-[11px] font-mono text-emerald-300 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Synced: <strong>{githubMeta.stockCount}</strong> stocks • Date:{' '}
                    <strong>{githubMeta.lastTradingDate}</strong>
                  </span>
                  <span className="text-slate-400">{githubMeta.fetchedAt}</span>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleFetchGitHubFromModal}
                  disabled={isSyncing}
                  className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>Fetch Latest from GitHub</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSyncMode('github');
                    if (!syncIntervalSec) setSyncIntervalSec(300);
                    handleFetchGitHubFromModal();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold"
                >
                  Set as Auto-Sync Source
                </button>
                <button
                  type="button"
                  onClick={() => setGithubUrl(DEFAULT_GITHUB_DATA_URL)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Default Repo URL
                </button>
              </div>
            </div>

            {/* Merge vs Replace Mode (for CSV / Sheets imports) */}
            <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs">
              <span className="text-slate-300 font-semibold">CSV Import Mode:</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCsvImportMode('merge')}
                  className={`px-3 py-1 rounded font-semibold ${
                    csvImportMode === 'merge'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  Merge / Update Existing
                </button>
                <button
                  type="button"
                  onClick={() => setCsvImportMode('replace')}
                  className={`px-3 py-1 rounded font-semibold ${
                    csvImportMode === 'replace'
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  Replace Screener
                </button>
              </div>
            </div>

            {/* 2. Google Sheets Live Link */}
            <div className="space-y-2 bg-slate-950/70 border border-slate-800 rounded-xl p-3.5">
              <div className="text-xs font-bold text-emerald-300">
                2. Google Sheets Live Link (Auto-converts /edit or /pub CSV links)
              </div>
              <input
                type="text"
                value={sheetUrl}
                onChange={(e) => setSheetUrl(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/.../edit#gid=0"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleFetchGoogleSheet}
                  disabled={isSyncing}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  Fetch &amp; Merge Now
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSyncMode('sheets');
                    if (!syncIntervalSec) setSyncIntervalSec(60);
                    handleFetchGoogleSheet();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-300 text-xs font-semibold"
                >
                  Enable Auto-Sync on Timer (60s)
                </button>
              </div>
            </div>

            {/* 3. Local CSV Upload */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) handleLocalCsvFile(file);
              }}
              className="border-2 border-dashed border-slate-700 hover:border-emerald-500/60 rounded-xl p-5 text-center space-y-2 bg-slate-950/50 transition"
            >
              <Upload className="w-6 h-6 text-emerald-400 mx-auto" />
              <div className="text-xs font-bold text-white">
                3. Drag &amp; Drop Local .CSV File (NSE, Chartink, TradingView, Google Sheets)
              </div>
              <div className="flex justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => csvFileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
                >
                  Choose .CSV File
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Sample CSV</span>
                </button>
              </div>
              <input
                ref={csvFileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => handleLocalCsvFile(e.target.files?.[0])}
              />
            </div>

            {csvImportSummary && (
              <div
                className={`text-xs rounded-lg p-3 border ${
                  csvImportSummary.error
                    ? 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                    : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                }`}
              >
                {csvImportSummary.error ? (
                  <span>{csvImportSummary.error}</span>
                ) : (
                  <span>
                    Synced <strong>{csvImportSummary.parsed}</strong> rows from{' '}
                    <strong>{csvImportSummary.source}</strong> ({csvImportSummary.matched} updated,{' '}
                    {csvImportSummary.added} added).
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 3: IMAGE UPLOAD (CHART & SCREENSHOT VAULT)
      ==================================================================== */}
      {showUploadModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowUploadModal(false);
          }}
        >
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Camera className="w-5 h-5 text-purple-400" />
                <span>Upload Chart Screenshot / Broker Capture</span>
              </h3>
              <button
                onClick={() => setShowUploadModal(false)}
                className="p-1 rounded bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) handleImageFileSelected(file);
              }}
              onClick={() => imageFileInputRef.current?.click()}
              className="cursor-pointer border-2 border-dashed border-slate-700 hover:border-purple-500/60 rounded-xl p-4 text-center bg-slate-950/70 transition"
            >
              {uploadDraft.dataUrl ? (
                <img
                  src={uploadDraft.dataUrl}
                  alt="Preview"
                  className="max-h-44 mx-auto rounded-lg object-contain"
                />
              ) : (
                <div className="py-4 space-y-1.5">
                  <Upload className="w-6 h-6 text-purple-400 mx-auto" />
                  <div className="text-xs font-bold text-white">
                    Tap to select from iPad Photos / Files, Drag &amp; Drop, or Paste (Ctrl+V)
                  </div>
                  <div className="text-[11px] text-slate-400">Supports PNG, JPG, WEBP</div>
                </div>
              )}
              <input
                ref={imageFileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImageFileSelected(e.target.files?.[0])}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold">Ticker</label>
                <input
                  type="text"
                  list="screener-tickers"
                  value={uploadDraft.ticker}
                  onChange={(e) => setUploadDraft((p) => ({ ...p, ticker: e.target.value }))}
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-2 py-1.5 font-mono text-white"
                />
                <datalist id="screener-tickers">
                  {stocks.map((s) => (
                    <option key={s.symbol} value={s.symbol} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold">Timeframe</label>
                <select
                  value={uploadDraft.timeframe}
                  onChange={(e) => setUploadDraft((p) => ({ ...p, timeframe: e.target.value }))}
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-white"
                >
                  {['5m', '15m ORB', '1H', 'Daily', 'Weekly'].map((tf) => (
                    <option key={tf} value={tf}>
                      {tf}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold">Setup Tag</label>
                <select
                  value={uploadDraft.setupTag}
                  onChange={(e) => setUploadDraft((p) => ({ ...p, setupTag: e.target.value }))}
                  className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-white"
                >
                  {['Breakout', 'Pullback', 'ORB', 'Option Chain', 'Broker Position'].map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs font-mono">
              <input
                type="text"
                placeholder="Entry ₹"
                value={uploadDraft.entry}
                onChange={(e) => setUploadDraft((p) => ({ ...p, entry: e.target.value }))}
                className="bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white"
              />
              <input
                type="text"
                placeholder="Stop-Loss ₹"
                value={uploadDraft.sl}
                onChange={(e) => setUploadDraft((p) => ({ ...p, sl: e.target.value }))}
                className="bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-rose-300"
              />
              <input
                type="text"
                placeholder="Target ₹"
                value={uploadDraft.target}
                onChange={(e) => setUploadDraft((p) => ({ ...p, target: e.target.value }))}
                className="bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-emerald-300"
              />
            </div>

            <textarea
              rows={2}
              placeholder="Trade notes / catalyst..."
              value={uploadDraft.notes}
              onChange={(e) => setUploadDraft((p) => ({ ...p, notes: e.target.value }))}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white"
            />

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowUploadModal(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveVaultImage}
                disabled={!uploadDraft.dataUrl}
                className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold"
              >
                Save to Vault
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          LIGHTBOX FULLSCREEN VIEWER FOR VAULT IMAGES
      ==================================================================== */}
      {lightboxImage && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/90 backdrop-blur-md p-4">
          <div className="flex items-center justify-between text-xs pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-cyan-300 text-sm">
                {lightboxImage.ticker}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200">
                {lightboxImage.timeframe}
              </span>
              <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300">
                {lightboxImage.setupTag}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setLightboxZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                className="p-1.5 rounded bg-slate-800 text-white hover:bg-slate-700"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="font-mono text-slate-300 w-12 text-center">
                {Math.round(lightboxZoom * 100)}%
              </span>
              <button
                onClick={() => setLightboxZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                className="p-1.5 rounded bg-slate-800 text-white hover:bg-slate-700"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => setLightboxImage(null)}
                className="p-1.5 rounded bg-rose-600 text-white hover:bg-rose-500 ml-2"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto flex items-center justify-center p-4">
            <img
              src={lightboxImage.dataUrl}
              alt={lightboxImage.ticker}
              style={{ transform: `scale(${lightboxZoom})` }}
              className="max-w-full max-h-full object-contain transition-transform"
            />
          </div>
        </div>
      )}
    </div>
  );
}