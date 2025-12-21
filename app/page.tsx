'use client';

import { useState, useEffect, useRef } from 'react';
import { TrendingUp, TrendingDown, Activity, Wifi, RefreshCw } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/stocks/2';
const FETCH_INTERVAL = 10000;

interface Stock {
  symbol: string;
  particulars: string;
  category: string;
  quantity: number;
  cmp: number;
  currency: string;
  changePercent: number | null;
  peRatio: number | null;
  latestEarnings: number | null;
  investment: number;
  presentValue: number;
  gainLoss: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
}

interface Summary {
  totalInvestment: number;
  totalCurrentValue: number;
  totalProfitLoss: number;
  totalProfitLossPercent: number;
}

interface CategoryData {
  stocks: Stock[];
  totalInvestment: number;
  totalCurrentValue: number;
  totalGainLoss: number;
}

interface GroupedStocks {
  [category: string]: CategoryData;
}

export default function PortfolioDashboard() {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [userName, setUserName] = useState('');
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [connected, setConnected] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  const fetchIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const hasInitializedRef = useRef(false);

  // First useEffect: Mark component as mounted
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const fetchPortfolioData = async () => {
    try {
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const data = await response.json();

      setStocks(data.stocks || []);
      setSummary(data.summary || null);
      setUserName(data.name || '');
      setLastUpdate(new Date());
      setConnected(true);
      setIsInitialLoad(false);
    } catch (error) {
      console.error('Error fetching portfolio data:', error);
      setConnected(false);
      setIsInitialLoad(false);

      // Show error message if no data loaded yet
      if (stocks.length === 0) {
        console.warn('API server not reachable. Make sure your backend is running at:', API_URL);
      }
    }
  };

  // Second useEffect: Start fetching after mount
  useEffect(() => {
    if (!isMounted || hasInitializedRef.current) return;
    hasInitializedRef.current = true;

    fetchPortfolioData();
    fetchIntervalRef.current = setInterval(fetchPortfolioData, FETCH_INTERVAL);

    return () => {
      if (fetchIntervalRef.current) {
        clearInterval(fetchIntervalRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMounted]);

  const calculateDayChange = (cmp: number, dayHigh: number, dayLow: number) => {
    if (!dayHigh || !dayLow || cmp === 0) return null;
    // Calculate percentage change from day low to current price
    const changePercent = ((cmp - dayLow) / dayLow) * 100;
    return changePercent;
  };
  const formatCurrency = (value: number, currency: string = 'INR') =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2
    }).format(value);

  const formatPercent = (value: number) => {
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
    const colors: { [key: string]: string } = {
      'Technology': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      'Finance': 'bg-green-500/20 text-green-300 border-green-500/30',
      'Healthcare': 'bg-red-500/20 text-red-300 border-red-500/30',
      'Energy': 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
      'Consumer': 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    };
    return colors[category] || 'bg-gray-500/20 text-gray-300 border-gray-500/30';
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

  // Group stocks by category
  const groupedStocks: GroupedStocks = stocks.reduce((acc: GroupedStocks, stock: Stock) => {
    const category = stock.category || 'Uncategorized';
    if (!acc[category]) {
      acc[category] = {
        stocks: [],
        totalInvestment: 0,
        totalCurrentValue: 0,
        totalGainLoss: 0,
      };
    }
    acc[category].stocks.push(stock);
    acc[category].totalInvestment += stock.investment;
    acc[category].totalCurrentValue += stock.presentValue;
    acc[category].totalGainLoss += stock.gainLoss;
    return acc;
  }, {});

  // Sort categories by current value
  const sortedCategories = Object.entries(groupedStocks).sort(
    (a, b) => b[1].totalCurrentValue - a[1].totalCurrentValue
  );

  // Don't render anything until mounted (prevents hydration mismatch)
  if (!isMounted) {
    return null;
  }

  if (isInitialLoad && stocks.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center">
        <div className="text-center max-w-md">
          <RefreshCw className="w-12 h-12 text-blue-400 animate-spin mx-auto mb-4" />
          <p className="text-white text-lg mb-2">Connecting to portfolio...</p>
          <p className="text-slate-400 text-sm">
            Make sure your backend server is running at:<br />
            <code className="text-blue-400">{API_URL}</code>
          </p>
        </div>
      </div>
    );
  }

  // Show error state if API is not reachable and no data
  if (!connected && stocks.length === 0 && !isInitialLoad) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center">
        <div className="text-center max-w-md">
          <Activity className="w-16 h-16 text-red-400 mx-auto mb-4 opacity-50" />
          <p className="text-white text-xl mb-2">Unable to Connect</p>
          <p className="text-slate-400 mb-4">
            Could not reach the API server at:<br />
            <code className="text-blue-400 bg-slate-800 px-2 py-1 rounded mt-2 inline-block">{API_URL}</code>
          </p>
          <p className="text-slate-500 text-sm mb-4">
            Please make sure your backend server is running.
          </p>
          <button
            onClick={fetchPortfolioData}
            className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition-colors"
          >
            Retry Connection
          </button>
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
              <Activity className="w-10 h-10 text-blue-400" />
              {userName ? `${userName}'s Portfolio` : 'Live Portfolio'}
            </h1>
            <div className="flex items-center gap-3">
              {connected ? (
                <div className="flex items-center gap-2 bg-green-500/20 px-4 py-2 rounded-full border border-green-500/30">
                  <Wifi className="w-5 h-5 text-green-400" />
                  <span className="text-green-400 font-medium">Live</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 bg-yellow-500/20 px-4 py-2 rounded-full border border-yellow-500/30">
                  <RefreshCw className="w-5 h-5 text-yellow-400 animate-spin" />
                  <span className="text-yellow-400 font-medium">Connecting...</span>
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
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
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
                {summary.totalProfitLossPercent >= 0 ?
                  <TrendingUp className="w-6 h-6 text-green-400" /> :
                  <TrendingDown className="w-6 h-6 text-red-400" />
                }
              </div>
            </div>
          </div>
        )}

        {/* Stocks by Category */}
        <div className="space-y-6">
          {sortedCategories.map(([category, data]) => (
            <div key={category} className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700 overflow-hidden">
              {/* Category Header */}
              <div className="bg-slate-900/70 px-6 py-4 border-b border-slate-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span className={`px-4 py-1.5 rounded-full text-sm font-bold border ${getCategoryColor(category)}`}>
                      {category}
                    </span>
                    <span className="text-slate-400 text-sm">{data.stocks.length} stocks</span>
                  </div>
                  <div className="flex gap-6 text-sm">
                    <div className="text-right">
                      <p className="text-slate-400">Invested</p>
                      <p className="text-white font-bold">{formatCurrency(data.totalInvestment)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-400">Current</p>
                      <p className="text-white font-bold">{formatCurrency(data.totalCurrentValue)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-400">P/L</p>
                      <p className={`font-bold ${data.totalGainLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {formatCurrency(data.totalGainLoss)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Stocks Table */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-800/50 text-slate-400 text-xs uppercase">
                      <th className="px-6 py-3 text-left font-medium">Stock</th>
                      <th className="px-4 py-3 text-right font-medium">Qty</th>
                      <th className="px-4 py-3 text-right font-medium">Current Price</th>
                      <th className="px-4 py-3 text-right font-medium">Day High</th>
                      <th className="px-4 py-3 text-right font-medium">Day Low</th>
                      <th className="px-4 py-3 text-right font-medium">Day Change</th>
                      <th className="px-4 py-3 text-right font-medium">P/E</th>
                      <th className="px-4 py-3 text-right font-medium">EPS</th>
                      <th className="px-4 py-3 text-right font-medium">Investment</th>
                      <th className="px-4 py-3 text-right font-medium">Current Value</th>
                      <th className="px-4 py-3 text-right font-medium">P/L</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.stocks.map((stock) => {
                      const dayChange = calculateDayChange(stock.cmp, stock.dayHigh, stock.dayLow);
                      return (
                        <tr key={stock.symbol} className="border-t border-slate-700/50 hover:bg-slate-700/30 transition-colors">
                          <td className="px-6 py-4">
                            <div>
                              <p className="text-white font-medium">{stock.particulars}</p>
                              <p className="text-slate-400 text-sm">{stock.symbol}</p>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-right text-white">{stock.quantity}</td>
                          <td className="px-4 py-4 text-right">
                            <p className="text-white font-medium">
                              {stock.cmp ? formatCurrency(stock.cmp, stock.currency) : '-'}
                            </p>
                          </td>
                          <td className="px-4 py-4 text-right text-slate-300">
                            {stock.dayHigh ? formatCurrency(stock.dayHigh, stock.currency) : '-'}
                          </td>
                          <td className="px-4 py-4 text-right text-slate-300">
                            {stock.dayLow ? formatCurrency(stock.dayLow, stock.currency) : '-'}
                          </td>
                          <td className="px-4 py-4 text-right">
                            {stock.changePercent !== null && stock.changePercent !== undefined ? (
                              <span className={`font-medium ${stock.changePercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                {formatPercent(stock.changePercent)}
                              </span>
                            ) : dayChange !== null ? (
                              <span className={`font-medium ${dayChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                {formatPercent(dayChange)}
                              </span>
                            ) : (
                              <span className="text-slate-500">-</span>
                            )}
                          </td>
                          <td className="px-4 py-4 text-right text-slate-300">
                            {stock.peRatio ? stock.peRatio.toFixed(2) : '-'}
                          </td>
                          <td className="px-4 py-4 text-right text-slate-300">
                            {stock.latestEarnings ? stock.latestEarnings.toFixed(2) : '-'}
                          </td>
                          <td className="px-4 py-4 text-right text-white">
                            {formatCurrency(stock.investment, stock.currency)}
                          </td>
                          <td className="px-4 py-4 text-right text-white">
                            {formatCurrency(stock.presentValue, stock.currency)}
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div>
                              <p className={`font-bold ${stock.gainLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                {formatCurrency(stock.gainLoss, stock.currency)}
                              </p>
                              <p className={`text-sm ${stock.gainLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                {formatPercent((stock.gainLoss / stock.investment) * 100)}
                              </p>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>

        {stocks.length === 0 && !isInitialLoad && (
          <div className="text-center py-16 text-slate-400">
            <Activity className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-xl">No stocks in portfolio</p>
          </div>
        )}
      </div>
    </div>
  );
}