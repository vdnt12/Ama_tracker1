'use client'

import { useState } from 'react'
import { Settings, Bell, Mail, Moon, Sun, Trash2, Clock } from 'lucide-react'
import Link from 'next/link'

export default function SettingsPage() {
  const [notificationPreferences, setNotificationPreferences] = useState({
    notifyEmail: true,
    notifyInapp: true,
    alertTypes: ['buybox_change', 'price_decrease'],
  })
  const [theme, setTheme] = useState('light')

  const trackedItems = [
    {
      id: 1,
      asin: 'B08N5KWB9H',
      title: 'Apple iPhone 13 (128GB) - Midnight',
      trackedSince: '2024-01-15',
    },
    {
      id: 2,
      asin: 'B09JQL3X5P',
      title: 'Samsung Galaxy S23 5G (256GB) - Phantom Black',
      trackedSince: '2024-01-20',
    },
  ]

  const handleAlertTypeToggle = (type: string) => {
    setNotificationPreferences(prev => ({
      ...prev,
      alertTypes: prev.alertTypes.includes(type)
        ? prev.alertTypes.filter(t => t !== type)
        : [...prev.alertTypes, type],
    }))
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
              <Link href="/alerts" className="text-white hover:text-orange transition-colors">
                Alerts
              </Link>
              <Link href="/settings" className="text-orange font-medium">
                Settings
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-semibold mb-6">Settings</h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Notification Preferences */}
          <div className="bg-surface rounded-lg shadow-sm p-6 border border-gray-200">
            <div className="flex items-center gap-2 mb-4">
              <Bell className="w-5 h-5 text-orange" />
              <h2 className="text-xl font-semibold">Notification Preferences</h2>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-text-secondary" />
                  <span>Email Notifications</span>
                </div>
                <button
                  onClick={() => setNotificationPreferences(prev => ({ ...prev, notifyEmail: !prev.notifyEmail }))}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    notificationPreferences.notifyEmail ? 'bg-orange' : 'bg-gray-300'
                  }`}
                >
                  <div
                    className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${
                      notificationPreferences.notifyEmail ? 'translate-x-6' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-text-secondary" />
                  <span>In-App Notifications</span>
                </div>
                <button
                  onClick={() => setNotificationPreferences(prev => ({ ...prev, notifyInapp: !prev.notifyInapp }))}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    notificationPreferences.notifyInapp ? 'bg-orange' : 'bg-gray-300'
                  }`}
                >
                  <div
                    className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${
                      notificationPreferences.notifyInapp ? 'translate-x-6' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <p className="font-medium mb-3">Alert Types</p>
                <div className="space-y-2">
                  {['buybox_change', 'price_decrease', 'price_increase', 'stock_change', 'new_seller'].map((type) => (
                    <label key={type} className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationPreferences.alertTypes.includes(type)}
                        onChange={() => handleAlertTypeToggle(type)}
                        className="w-4 h-4 text-orange rounded"
                      />
                      <span className="text-sm capitalize">
                        {type.replace('_', ' ')}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Display Preferences */}
          <div className="bg-surface rounded-lg shadow-sm p-6 border border-gray-200">
            <div className="flex items-center gap-2 mb-4">
              <Settings className="w-5 h-5 text-orange" />
              <h2 className="text-xl font-semibold">Display Preferences</h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {theme === 'light' ? <Sun className="w-5 h-5 text-text-secondary" /> : <Moon className="w-5 h-5 text-text-secondary" />}
                  <span>Theme</span>
                </div>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="auto">Auto</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <span>Currency</span>
                <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange">
                  <option>₹ INR</option>
                  <option>$ USD</option>
                  <option>€ EUR</option>
                </select>
              </div>
            </div>
          </div>

          {/* Tracked Items Management */}
          <div className="bg-surface rounded-lg shadow-sm p-6 border border-gray-200 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-orange" />
                <h2 className="text-xl font-semibold">Tracked Items</h2>
              </div>
              <span className="text-sm text-text-secondary">{trackedItems.length} items tracked</span>
            </div>

            <div className="space-y-3">
              {trackedItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <div className="flex-1">
                    <p className="font-medium">{item.title}</p>
                    <p className="text-sm text-text-secondary">ASIN: {item.asin} • Tracked since: {item.trackedSince}</p>
                  </div>
                  <button className="text-terracotta hover:text-red-700 flex items-center gap-1">
                    <Trash2 className="w-4 h-4" />
                    <span className="text-sm font-medium">Untrack</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Refresh Information */}
          <div className="bg-surface rounded-lg shadow-sm p-6 border border-gray-200 lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-5 h-5 text-orange" />
              <h2 className="text-xl font-semibold">Data Refresh Schedule</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-text-secondary mb-1">Refresh Cadence</p>
                <p className="text-lg font-semibold">Every 12 hours</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-text-secondary mb-1">Last Refresh</p>
                <p className="text-lg font-semibold">2 hours ago</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-text-secondary mb-1">Next Refresh</p>
                <p className="text-lg font-semibold">10 hours</p>
              </div>
            </div>

            <p className="text-sm text-text-secondary mt-4">
              Data is automatically refreshed every 12 hours to detect Buy Box changes, price movements, and stock updates.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
