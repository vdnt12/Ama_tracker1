'use client'

import { useState } from 'react'
import { TrendingUp, Calendar, ArrowUp, ArrowDown, Minus } from 'lucide-react'
import Link from 'next/link'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

export default function HistoryPage() {
  const [selectedRange, setSelectedRange] = useState('30d')

  const mockPriceHistory = [
    { date: '2024-01-01', price: 62999 },
    { date: '2024-01-08', price: 61999 },
    { date: '2024-01-15', price: 60999 },
    { date: '2024-01-22', price: 59999 },
    { date: '2024-01-29', price: 59900 },
  ]

  const trackedItems = [
    {
      asin: 'B08N5KWB9H',
      title: 'Apple iPhone 13 (128GB) - Midnight',
      currentPrice: 59900,
      trend: 'down' as const,
      lastUpdated: '2 hours ago',
    },
    {
      asin: 'B09JQL3X5P',
      title: 'Samsung Galaxy S23 5G (256GB) - Phantom Black',
      currentPrice: 64999,
      trend: 'up' as const,
      lastUpdated: '5 hours ago',
    },
  ]

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-navy text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Link href="/" className="text-orange font-bold text-xl">
                AMA Tracker
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/" className="text-white hover:text-orange transition-colors">
                Home
              </Link>
              <Link href="/history" className="text-orange font-medium">
                History
              </Link>
              <Link href="/alerts" className="text-white hover:text-orange transition-colors">
                Alerts
              </Link>
              <Link href="/settings" className="text-white hover:text-orange transition-colors">
                Settings
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-semibold mb-6">Price History</h1>

        {/* Tracked Items List */}
        <div className="bg-surface rounded-lg shadow-sm p-6 mb-8 border border-gray-200">
          <h2 className="text-xl font-semibold mb-4">Tracked Items</h2>
          <div className="space-y-4">
            {trackedItems.map((item) => (
              <div
                key={item.asin}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
              >
                <div className="flex-1">
                  <h3 className="font-medium mb-1">{item.title}</h3>
                  <p className="text-sm text-text-secondary">ASIN: {item.asin}</p>
                </div>
                <div className="flex items-center gap-8">
                  <div>
                    <p className="text-sm text-text-secondary">Current Price</p>
                    <p className="text-lg font-semibold text-tabular-nums">₹{item.currentPrice.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-text-secondary">Trend</p>
                    <div className="flex items-center gap-1">
                      {item.trend === 'up' && <ArrowUp className="w-4 h-4 text-terracotta" />}
                      {item.trend === 'down' && <ArrowDown className="w-4 h-4 text-green" />}
                      {item.trend === 'flat' && <Minus className="w-4 h-4 text-text-secondary" />}
                      <span className={`text-sm font-medium ${
                        item.trend === 'up' ? 'text-terracotta' : 
                        item.trend === 'down' ? 'text-green' : 'text-text-secondary'
                      }`}>
                        {item.trend === 'up' ? 'Up' : item.trend === 'down' ? 'Down' : 'Flat'}
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-text-secondary">Updated</p>
                    <p className="text-sm">{item.lastUpdated}</p>
                  </div>
                  <button className="bg-orange hover:bg-orange-dark text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                    View History
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Price History Chart */}
        <div className="bg-surface rounded-lg shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold">Buy Box Price History</h2>
            <div className="flex gap-2">
              <button
                onClick={() => setSelectedRange('7d')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedRange === '7d' ? 'bg-orange text-white' : 'bg-gray-100 text-text-secondary hover:bg-gray-200'
                }`}
              >
                7 Days
              </button>
              <button
                onClick={() => setSelectedRange('30d')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedRange === '30d' ? 'bg-orange text-white' : 'bg-gray-100 text-text-secondary hover:bg-gray-200'
                }`}
              >
                30 Days
              </button>
              <button
                onClick={() => setSelectedRange('90d')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedRange === '90d' ? 'bg-orange text-white' : 'bg-gray-100 text-text-secondary hover:bg-gray-200'
                }`}
              >
                90 Days
              </button>
              <button
                onClick={() => setSelectedRange('all')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedRange === 'all' ? 'bg-orange text-white' : 'bg-gray-100 text-text-secondary hover:bg-gray-200'
                }`}
              >
                All Time
              </button>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockPriceHistory}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="price" stroke="#E47911" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </main>
    </div>
  )
}
