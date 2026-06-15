'use client'

import { useState } from 'react'
import { Bell, Check, Filter, Clock, TrendingUp, TrendingDown, Package, AlertCircle } from 'lucide-react'
import Link from 'next/link'

export default function AlertsPage() {
  const [filterType, setFilterType] = useState('all')
  const [showUnreadOnly, setShowUnreadOnly] = useState(false)

  const alerts = [
    {
      id: 1,
      type: 'buybox_change',
      message: 'Buy Box for ASIN B08N5KWB9H changed from Amazon Retail (₹59,900) to Cloudtail India (₹58,500)',
      asin: 'B08N5KWB9H',
      isRead: false,
      createdAt: '2 hours ago',
    },
    {
      id: 2,
      type: 'price_decrease',
      message: 'Amazon Retail reduced price for ASIN B08N5KWB9H from ₹59,900 to ₹58,500',
      asin: 'B08N5KWB9H',
      isRead: false,
      createdAt: '2 hours ago',
    },
    {
      id: 3,
      type: 'stock_change',
      message: 'Appario Retail stock status for ASIN B08N5KWB9H changed from in_stock to low_stock',
      asin: 'B08N5KWB9H',
      isRead: true,
      createdAt: '5 hours ago',
    },
    {
      id: 4,
      type: 'new_seller',
      message: 'New seller Digital World appeared for ASIN B09JQL3X5P at ₹62,000',
      asin: 'B09JQL3X5P',
      isRead: true,
      createdAt: '1 day ago',
    },
  ]

  const filteredAlerts = alerts.filter(alert => {
    if (showUnreadOnly && alert.isRead) return false
    if (filterType !== 'all' && alert.type !== filterType) return false
    return true
  })

  const unreadCount = alerts.filter(a => !a.isRead).length

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'buybox_change':
        return <TrendingUp className="w-5 h-5 text-orange" />
      case 'price_decrease':
        return <TrendingDown className="w-5 h-5 text-green" />
      case 'price_increase':
        return <TrendingUp className="w-5 h-5 text-terracotta" />
      case 'stock_change':
        return <Package className="w-5 h-5 text-orange" />
      case 'new_seller':
        return <AlertCircle className="w-5 h-5 text-orange" />
      default:
        return <Bell className="w-5 h-5" />
    }
  }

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
              <Link href="/history" className="text-white hover:text-orange transition-colors">
                History
              </Link>
              <Link href="/alerts" className="text-orange font-medium flex items-center">
                <Bell className="w-4 h-4 mr-1" />
                Alerts
                {unreadCount > 0 && (
                  <span className="bg-orange text-white text-xs px-2 py-0.5 rounded-full ml-1">
                    {unreadCount}
                  </span>
                )}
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
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold">Alerts</h1>
          <button className="text-orange hover:text-orange-dark font-medium">
            Mark all as read
          </button>
        </div>

        {/* Filters */}
        <div className="bg-surface rounded-lg shadow-sm p-4 mb-6 border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-text-secondary" />
              <span className="text-sm font-medium">Filter:</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setFilterType('all')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  filterType === 'all' ? 'bg-orange text-white' : 'bg-gray-100 text-text-secondary hover:bg-gray-200'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilterType('buybox_change')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  filterType === 'buybox_change' ? 'bg-orange text-white' : 'bg-gray-100 text-text-secondary hover:bg-gray-200'
                }`}
              >
                Buy Box Changes
              </button>
              <button
                onClick={() => setFilterType('price_decrease')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  filterType === 'price_decrease' ? 'bg-orange text-white' : 'bg-gray-100 text-text-secondary hover:bg-gray-200'
                }`}
              >
                Price Drops
              </button>
              <button
                onClick={() => setFilterType('stock_change')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  filterType === 'stock_change' ? 'bg-orange text-white' : 'bg-gray-100 text-text-secondary hover:bg-gray-200'
                }`}
              >
                Stock Changes
              </button>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <input
                type="checkbox"
                id="unreadOnly"
                checked={showUnreadOnly}
                onChange={(e) => setShowUnreadOnly(e.target.checked)}
                className="w-4 h-4 text-orange rounded"
              />
              <label htmlFor="unreadOnly" className="text-sm text-text-secondary">
                Unread only
              </label>
            </div>
          </div>
        </div>

        {/* Alerts List */}
        <div className="space-y-4">
          {filteredAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`bg-surface rounded-lg shadow-sm p-4 border ${
                !alert.isRead ? 'border-orange-200 bg-orange-50/50' : 'border-gray-200'
              } hover:bg-gray-50 transition-colors`}
            >
              <div className="flex items-start gap-4">
                <div className="mt-1">
                  {getAlertIcon(alert.type)}
                </div>
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium mb-1">{alert.message}</p>
                      <p className="text-sm text-text-secondary">ASIN: {alert.asin}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-text-secondary flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {alert.createdAt}
                      </span>
                      {!alert.isRead && (
                        <button className="text-orange hover:text-orange-dark">
                          <Check className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredAlerts.length === 0 && (
          <div className="bg-surface rounded-lg shadow-sm p-12 border border-gray-200 text-center">
            <Bell className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-text-secondary">No alerts found</p>
          </div>
        )}
      </main>
    </div>
  )
}
