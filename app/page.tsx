'use client';

import { useState, useEffect, useRef, Fragment } from 'react';
import { TrendingUp, TrendingDown, Activity, Wifi, WifiOff, RefreshCw } from 'lucide-react';

interface Stock {
  particulars: string;
  purchasePrice: number;
  quantity: number;
  investment: number;
  portfolioPercent: number;
  exchange: string;
  cmp: number;
  presentValue: number;
  gainLoss: number;
  peRatio: number | null;
  latestEarnings: number | null;  // This is EPS value
  symbol: string;
  category: string;
  currency: string;
  changePercent: number | null;
  dayHigh: number;
  dayLow: number;
  volume: number;
  lastUpdated: string;
  error: string | null;
}

interface Summary {
  totalInvestment: number;
  totalCurrentValue: number;
  totalProfitLoss: number;
  totalProfitLossPercent: number;
  totalStocks: number;
  successfulFetches: number;
  failedFetches: number;
  peRatiosFetched: number;
  epsFetched: number;
  lastUpdated: string;
}

interface ApiResponse {
  userId: number;
  name: string;
  summary: Summary;
  stocks: Stock[];
}

const STORAGE_KEY = 'portfolio_cache';
const LAST_UPDATE_KEY = 'portfolio_last_update';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/stocks/2';
const FETCH_INTERVAL = 10000; // 10 seconds

// Helper functions to safely access localStorage
const getFromStorage = (key: string): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const saveToStorage = (key: string, value: string): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.error('Error saving to localStorage:', error);
  }
};

export default function PortfolioDashboard() {
  // Initialize with empty state to avoid hydration errors
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [userName, setUserName] = useState<string>('');
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [connected, setConnected] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  const fetchIntervalRef = useRef<NodeJS.Timeout>();
  const hasInitializedRef = useRef(false);

  // Load cached data after mount to avoid hydration mismatch
  useEffect(() => {
    setIsMounted(true);

    const cached = getFromStorage(STORAGE_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (parsed.stocks && parsed.stocks.length > 0) {
          setStocks(parsed.stocks);
          setSummary(parsed.summary || null);
          setUserName(parsed.userName || '');
          setIsInitialLoad(false);
        }
      } catch (error) {
        console.error('Error loading cached data:', error);
      }
    }

    const lastUpdateCached = getFromStorage(LAST_UPDATE_KEY);
    if (lastUpdateCached) {
      setLastUpdate(new Date(lastUpdateCached));
    }
  }, []);

  // Fetch data from API
  const fetchPortfolioData = async () => {
    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data: ApiResponse = await response.json();

      // Update state with fetched data
      setStocks(data.stocks);
      setSummary(data.summary);
      setUserName(data.name);
      setLastUpdate(new Date());
      setConnected(true);
      setIsInitialLoad(false);

      // Save to cache
      saveToCache({
        stocks: data.stocks,
        summary: data.summary,
        userName: data.name
      });
    } catch (error) {
      console.error('Error fetching portfolio data:', error);
      setConnected(false);
    }
  };

  // Start polling once component mounts
  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;

    // Fetch immediately on mount
    fetchPortfolioData();

    // Set up interval to fetch every 10 seconds
    fetchIntervalRef.current = setInterval(fetchPortfolioData, FETCH_INTERVAL);

    // Cleanup on unmount
    return () => {
      if (fetchIntervalRef.current) {
        clearInterval(fetchIntervalRef.current);
      }
    };
  }, []);

  const saveToCache = (data: { stocks: Stock[], summary: Summary, userName: string }) => {
    try {
      saveToStorage(STORAGE_KEY, JSON.stringify(data));
      const now = new Date().toISOString();
      saveToStorage(LAST_UPDATE_KEY, now);
    } catch (error) {
      console.error('Error saving to cache:', error);
    }
  };

  const formatCurrency = (value: number, currency: string = 'INR') =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency, minimumFractionDigits: 2 }).format(value);

  const formatPercent = (value: number | string) => {
    const num = parseFloat(value.toString());
    return `${num >= 0 ? '+' : ''}${num.toFixed(2)}%`;
  };

  const formatVolume = (value: number) => {
    if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(2)}K`;
    return value.toString();
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'Technology': 'bg-blue-100 text-blue-800',
      'Finance': 'bg-green-100 text-green-800',
      'Healthcare': 'bg-red-100 text-red-800',
      'Energy': 'bg-yellow-100 text-yellow-800',
      'Consumer': 'bg-purple-100 text-purple-800',
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  const getTimeSinceUpdate = () => {
    if (!lastUpdate) return '';
    const seconds = Math.floor((Date.now() - lastUpdate.getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  // Show loading only on very first visit when no cached data exists
  if (isInitialLoad && stocks.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 text-blue-400 animate-spin mx-auto mb-4" />
          <p className="text-white text-lg">Connecting to portfolio...</p>
          <p className="text-slate-400 text-sm mt-2">Loading your portfolio data for the first time...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-4xl font-bold text-white flex items-center gap-3">
              <Activity className="w-10 h-10 text-blue-400" /> {userName ? `${userName}'s Portfolio` : 'Live Portfolio'}
            </h1>
            <div className="flex items-center gap-3">
              {!connected && stocks.length > 0 && (
                <div className="bg-yellow-500/20 px-3 py-1.5 rounded-full">
                  <span className="text-yellow-400 text-sm font-medium">Using cached data</span>
                </div>
              )}
              {connected ? (
                <div className="flex items-center gap-2 bg-green-500/20 px-4 py-2 rounded-full">
                  <Wifi className="w-5 h-5 text-green-400" />
                  <span className="text-green-400 font-medium">Live</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 bg-yellow-500/20 px-4 py-2 rounded-full">
                  <RefreshCw className="w-5 h-5 text-yellow-400 animate-spin" />
                  <span className="text-yellow-400 font-medium">Fetching...</span>
                </div>
              )}
            </div>
          </div>
          {lastUpdate && (
            <p className="text-slate-400 text-sm">
              Last updated: {lastUpdate.toLocaleTimeString()} ({getTimeSinceUpdate()})
            </p>
          )}
        </div>

        {/* Summary Cards */}
        {summary && (
          <>
            {/* Main Financial Summary */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700">
                <p className="text-slate-400 text-sm mb-1">Total Investment</p>
                <p className="text-white text-2xl font-bold">{formatCurrency(summary.totalInvestment)}</p>
              </div>
              <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700">
                <p className="text-slate-400 text-sm mb-1">Current Value</p>
                <p className="text-white text-2xl font-bold">{formatCurrency(summary.totalCurrentValue)}</p>
              </div>
              <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700">
                <p className="text-slate-400 text-sm mb-1">Total P/L</p>
                <p className={`text-2xl font-bold ${summary.totalProfitLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {formatCurrency(summary.totalProfitLoss)}
                </p>
              </div>
              <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700">
                <p className="text-slate-400 text-sm mb-1">Return</p>
                <div className="flex items-center gap-2">
                  <p className={`text-2xl font-bold ${summary.totalProfitLossPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {formatPercent(summary.totalProfitLossPercent)}
                  </p>
                  {summary.totalProfitLossPercent >= 0 ? <TrendingUp className="w-6 h-6 text-green-400" /> : <TrendingDown className="w-6 h-6 text-red-400" />}
                </div>
              </div>
            </div>

            {/* Additional Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-8">
              <div className="bg-slate-800/50 backdrop-blur rounded-xl p-4 border border-slate-700">
                <p className="text-slate-400 text-xs mb-1">Total Stocks</p>
                <p className="text-white text-xl font-bold">{summary.totalStocks}</p>
              </div>
              <div className="bg-slate-800/50 backdrop-blur rounded-xl p-4 border border-slate-700">
                <p className="text-slate-400 text-xs mb-1">Successful</p>
                <p className="text-green-400 text-xl font-bold">{summary.successfulFetches}</p>
              </div>
              <div className="bg-slate-800/50 backdrop-blur rounded-xl p-4 border border-slate-700">
                <p className="text-slate-400 text-xs mb-1">Failed</p>
                <p className="text-red-400 text-xl font-bold">{summary.failedFetches}</p>
              </div>
              {summary.peRatiosFetched !== undefined && (
                <div className="bg-slate-800/50 backdrop-blur rounded-xl p-4 border border-slate-700">
                  <p className="text-slate-400 text-xs mb-1">P/E Ratios</p>
                  <p className="text-blue-400 text-xl font-bold">{summary.peRatiosFetched}</p>
                </div>
              )}
              {summary.epsFetched !== undefined && (
                <div className="bg-slate-800/50 backdrop-blur rounded-xl p-4 border border-slate-700">
                  <p className="text-slate-400 text-xs mb-1">EPS Data</p>
                  <p className="text-purple-400 text-xl font-bold">{summary.epsFetched}</p>
                </div>
              )}
            </div>
          </>
        )}

        {/* Stocks Table */}
        <div className="overflow-x-auto bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700">
          <table className="min-w-full divide-y divide-slate-700">
            <thead>
              <tr className="bg-slate-900/70">
                <th className="px-4 py-3 text-left text-slate-400 text-sm font-medium">Stock</th>
                <th className="px-4 py-3 text-left text-slate-400 text-sm font-medium">Category</th>
                <th className="px-4 py-3 text-right text-slate-400 text-sm font-medium">Qty</th>
                <th className="px-4 py-3 text-right text-slate-400 text-sm font-medium">Current Price</th>
                <th className="px-4 py-3 text-right text-slate-400 text-sm font-medium">Day Change</th>
                <th className="px-4 py-3 text-right text-slate-400 text-sm font-medium">Day Range</th>
                <th className="px-4 py-3 text-right text-slate-400 text-sm font-medium">Volume</th>
                <th className="px-4 py-3 text-right text-slate-400 text-sm font-medium">P/E Ratio</th>
                <th className="px-4 py-3 text-right text-slate-400 text-sm font-medium">EPS</th>
                <th className="px-4 py-3 text-right text-slate-400 text-sm font-medium">Portfolio %</th>
                <th className="px-4 py-3 text-right text-slate-400 text-sm font-medium">Investment</th>
                <th className="px-4 py-3 text-right text-slate-400 text-sm font-medium">Current Value</th>
                <th className="px-4 py-3 text-right text-slate-400 text-sm font-medium">P/L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {Object.entries(
                stocks.reduce((acc, stock) => {
                  const category = stock.category || 'Uncategorized';
                  if (!acc[category]) {
                    acc[category] = {
                      stocks: [],
                      summary: {
                        investment: 0,
                        currentValue: 0,
                        gainLoss: 0,
                      }
                    };
                  }
                  acc[category].stocks.push(stock);
                  acc[category].summary.investment += stock.investment;
                  acc[category].summary.currentValue += stock.presentValue;
                  acc[category].summary.gainLoss += stock.gainLoss;
                  return acc;
                }, {} as Record<string, { stocks: Stock[], summary: { investment: number, currentValue: number, gainLoss: number } }>)
              ).sort((a, b) => b[1].summary.currentValue - a[1].summary.currentValue) // Sort sectors by value
                .map(([category, data]) => (
                  <Fragment key={category}>
                    {/* Sector Header */}
                    <tr key={`header-${category}`} className="bg-slate-800/80 border-t border-slate-600">
                      <td colSpan={10} className="px-4 py-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className={`px-3 py-1 rounded-full text-sm font-bold ${getCategoryColor(category)}`}>
                              {category}
                            </span>
                            <span className="text-slate-400 text-sm">
                              {data.stocks.length} stocks
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-300">
                        {formatCurrency(data.summary.investment)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-300">
                        {formatCurrency(data.summary.currentValue)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex flex-col items-end">
                          <span className={`font-bold ${data.summary.gainLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {formatCurrency(data.summary.gainLoss)}
                          </span>
                          <span className={`text-xs ${data.summary.gainLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {formatPercent((data.summary.gainLoss / data.summary.investment) * 100)}
                          </span>
                        </div>
                      </td>
                    </tr>

                    {/* Stock Rows */}
                    {data.stocks.map((stock) => (
                      <tr key={stock.symbol} className="hover:bg-slate-700/40 transition-colors border-t border-slate-700/50">
                        <td className="px-4 py-3 text-white font-medium pl-8">
                          {stock.particulars} <span className="text-slate-400 font-normal">({stock.symbol})</span>
                        </td>
                        <td className="px-4 py-3">
                          {/* Category column is now redundant in rows but kept for alignment if needed, or can be empty */}
                        </td>
                        <td className="px-4 py-3 text-right text-white">{stock.quantity}</td>
                        <td className="px-4 py-3 text-right">
                          <p className="text-white font-medium">{stock.cmp ? formatCurrency(stock.cmp, stock.currency) : 'Loading...'}</p>
                          {stock.lastUpdated && <p className="text-xs text-slate-400 mt-0.5">{new Date(stock.lastUpdated).toLocaleTimeString()}</p>}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {stock.changePercent !== null && stock.changePercent !== undefined ? (
                            <span className={`font-medium ${stock.changePercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                              {formatPercent(stock.changePercent)}
                            </span>
                          ) : (
                            <span className="text-slate-500">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {stock.dayLow && stock.dayHigh ? (
                            <div className="text-sm">
                              <p className="text-slate-300">{formatCurrency(stock.dayLow, stock.currency)}</p>
                              <p className="text-slate-500 text-xs">to</p>
                              <p className="text-slate-300">{formatCurrency(stock.dayHigh, stock.currency)}</p>
                            </div>
                          ) : (
                            <span className="text-slate-500">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-300">
                          {stock.volume ? formatVolume(stock.volume) : '-'}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-300">
                          {stock.peRatio ? stock.peRatio.toFixed(2) : '-'}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-300">
                          {stock.latestEarnings ? stock.latestEarnings.toFixed(2) : '-'}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-300">
                          {stock.portfolioPercent ? stock.portfolioPercent.toFixed(2) + '%' : '-'}
                        </td>
                        <td className="px-4 py-3 text-right text-white">{formatCurrency(stock.investment, stock.currency)}</td>
                        <td className="px-4 py-3 text-right text-white">{formatCurrency(stock.presentValue, stock.currency)}</td>
                        <td className="px-4 py-3 text-right">
                          <p className={`font-bold ${stock.gainLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>{formatCurrency(stock.gainLoss, stock.currency)}</p>
                          <p className={`text-sm ${stock.gainLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>{formatPercent((stock.gainLoss / stock.investment) * 100)}</p>
                        </td>
                      </tr>
                    ))}
                  </Fragment >
                ))}
            </tbody>
          </table>
          {stocks.length === 0 && !isInitialLoad && (
            <div className="text-center py-10 text-slate-400">
              <Activity className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-lg">No stocks in portfolio</p>
              <p className="text-sm mt-1">Connect to see your portfolio data</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}