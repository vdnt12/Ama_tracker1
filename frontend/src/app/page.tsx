'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, ShoppingCart, User, Menu, X, Star, Loader2 } from 'lucide-react';

const ProductSkeleton = () => (
  <div className="bg-white rounded-lg shadow-md overflow-hidden">
    <div className="aspect-square bg-gray-200 animate-pulse" />
    <div className="p-4">
      <div className="h-12 bg-gray-200 rounded animate-pulse mb-2" />
      <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4 mb-2" />
      <div className="h-6 bg-gray-200 rounded animate-pulse w-1/2 mb-2" />
      <div className="h-8 bg-gray-200 rounded animate-pulse w-1/3" />
    </div>
  </div>
);

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
    loadTrendingProducts();
  }, []);

  const loadTrendingProducts = async () => {
    setLoading(true);
    try {
      const mockProducts = [
        {
          id: 1,
          asin: 'B0CHX1WH1X',
          title: 'Apple iPhone 15 Pro Max (256 GB) - Natural Titanium',
          image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500',
          brand: 'Apple',
          rating: 4.6,
          reviewsCount: 125000,
          category: 'Electronics',
          bestPrice: 159900,
        },
        {
          id: 2,
          asin: 'B0CHX1WH2Y',
          title: 'Apple iPhone 15 Pro (256 GB) - Blue Titanium',
          image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500',
          brand: 'Apple',
          rating: 4.5,
          reviewsCount: 98000,
          category: 'Electronics',
          bestPrice: 134900,
        },
        {
          id: 3,
          asin: 'B0CHX1WH3Z',
          title: 'Samsung Galaxy S24 Ultra (256 GB) - Titanium Black',
          image: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=500',
          brand: 'Samsung',
          rating: 4.4,
          reviewsCount: 87000,
          category: 'Electronics',
          bestPrice: 129999,
        },
        {
          id: 4,
          asin: 'B0CHX1WH4A',
          title: 'OnePlus 12 (256 GB) - Flowy Emerald',
          image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=500',
          brand: 'OnePlus',
          rating: 4.3,
          reviewsCount: 65000,
          category: 'Electronics',
          bestPrice: 64999,
        },
        {
          id: 5,
          asin: 'B0CHX1WH5B',
          title: 'Google Pixel 8 Pro (256 GB) - Obsidian',
          image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=500',
          brand: 'Google',
          rating: 4.2,
          reviewsCount: 54000,
          category: 'Electronics',
          bestPrice: 106999,
        },
        {
          id: 6,
          asin: 'B0CHX1WH6C',
          title: 'Sony WH-1000XM5 Wireless Headphones',
          image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500',
          brand: 'Sony',
          rating: 4.7,
          reviewsCount: 92000,
          category: 'Electronics',
          bestPrice: 29990,
        },
      ];
      setProducts(mockProducts);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    
    const updated = [searchQuery, ...recentSearches.filter(s => s !== searchQuery)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('recentSearches', JSON.stringify(updated));

    try {
      const response = await fetch(`http://localhost:4000/api/search?q=${encodeURIComponent(searchQuery)}`);
      if (response.ok) {
        const data = await response.json();
        setProducts(data);
      }
    } catch (error) {
      console.error('Search error:', error);
      loadTrendingProducts();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-[#131A22] text-white sticky top-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-8">
              <Link href="/" className="text-2xl font-bold text-[#E47911]">
                AMA Tracker
              </Link>
              <div className="hidden md:flex space-x-6">
                <Link href="/" className="hover:text-[#E47911] transition font-medium">Home</Link>
                <Link href="/history" className="hover:text-[#E47911] transition font-medium">History</Link>
                <Link href="/alerts" className="hover:text-[#E47911] transition font-medium">Alerts</Link>
                <Link href="/settings" className="hover:text-[#E47911] transition font-medium">Settings</Link>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button className="p-2 hover:bg-[#232F3E] rounded transition">
                <User size={20} />
              </button>
              <button className="p-2 hover:bg-[#232F3E] rounded transition relative">
                <ShoppingCart size={20} />
                <span className="absolute -top-1 -right-1 bg-[#E47911] text-xs rounded-full w-5 h-5 flex items-center justify-center">0</span>
              </button>
              <button 
                className="md:hidden p-2 hover:bg-[#232F3E] rounded transition"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#232F3E] px-4 py-4 space-y-3 border-t border-gray-700">
            <Link href="/" className="block hover:text-[#E47911] transition font-medium py-2">Home</Link>
            <Link href="/history" className="block hover:text-[#E47911] transition font-medium py-2">History</Link>
            <Link href="/alerts" className="block hover:text-[#E47911] transition font-medium py-2">Alerts</Link>
            <Link href="/settings" className="block hover:text-[#E47911] transition font-medium py-2">Settings</Link>
          </div>
        )}
      </nav>

      <div className="bg-[#131A22] py-6 sticky top-16 z-40 shadow-md">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex">
            <input
              type="text"
              placeholder="Search by ASIN, product name, or brand..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 px-4 py-3 rounded-l-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#E47911]"
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
            <button
              onClick={handleSearch}
              disabled={loading}
              className="bg-[#E47911] hover:bg-[#D47911] disabled:bg-gray-500 px-6 py-3 rounded-r-md font-medium transition flex items-center"
            >
              {loading ? <Loader2 size={20} className="animate-spin" /> : <Search size={20} />}
            </button>
          </div>
          
          {recentSearches.length > 0 && !searchQuery && (
            <div className="mt-4 flex flex-wrap gap-2">
              {recentSearches.map((search, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setSearchQuery(search);
                    handleSearch();
                  }}
                  className="bg-[#232F3E] hover:bg-[#374141] px-3 py-1 rounded-full text-sm transition"
                >
                  {search}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            {searchQuery ? `Search Results for "${searchQuery}"` : 'Trending Products'}
          </h2>
          
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <ProductSkeleton key={i} />
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {products.map((product) => (
                  <Link
                    key={product.id}
                    href={`/product/${product.id}`}
                    className="bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow overflow-hidden group"
                  >
                    <div className="aspect-square bg-gray-100 relative overflow-hidden">
                      <img
                        src={product.image}
                        alt={product.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-gray-900 line-clamp-2 mb-2 min-h-[48px]">
                        {product.title}
                      </h3>
                      <div className="flex items-center mb-2">
                        <div className="flex items-center bg-[#E47911] text-white px-2 py-0.5 rounded text-sm">
                          <Star size={12} className="fill-current mr-1" />
                          <span className="font-semibold">{product.rating}</span>
                        </div>
                        <span className="text-gray-600 text-sm ml-2">({(product.reviewsCount || 0).toLocaleString()})</span>
                      </div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xl font-bold text-[#B12704]">
                          ₹{product.bestPrice?.toLocaleString() || 'N/A'}
                        </span>
                        <span className="text-sm text-gray-600">{product.brand}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {products.length === 0 && !loading && (
                <div className="text-center py-20">
                  <p className="text-gray-600 text-lg">No products found. Try a different search term.</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
