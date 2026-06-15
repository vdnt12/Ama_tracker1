'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Star, Truck, Shield, ChevronLeft, ChevronRight, Loader2, ShoppingCart, Clock } from 'lucide-react';

export default function ProductDetail() {
  const params = useParams();
  const productId = params.id as string;
  
  const [product, setProduct] = useState<any>(null);
  const [sellers, setSellers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [scraping, setScraping] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [selectedImage, setSelectedImage] = useState(0);
  const [sortBy, setSortBy] = useState('totalPrice');

  useEffect(() => {
    let timerInterval: NodeJS.Timeout;
    
    if (scraping) {
      timerInterval = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    }
    
    return () => {
      if (timerInterval) clearInterval(timerInterval);
    };
  }, [scraping]);

  useEffect(() => {
    loadProductData();
  }, [productId]);

  const loadProductData = async () => {
    setLoading(true);
    setScraping(true);
    setElapsedTime(0);
    
    try {
      // In production, this would call the API with real scraper
      // For now, simulate scraping delay
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const mockProduct = {
        id: 1,
        asin: 'B0CHX1WH1X',
        title: 'Apple iPhone 15 Pro Max (256 GB) - Natural Titanium',
        description: 'The most powerful iPhone ever with A17 Pro chip, titanium design, and advanced camera system. Features 6.7-inch Super Retina XDR display, 48MP camera system, and all-day battery life.',
        image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800',
        images: [
          'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800',
          'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800&h=800',
          'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800&h=800',
          'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800&h=800',
        ],
        brand: 'Apple',
        rating: 4.6,
        reviewsCount: 125000,
        category: 'Electronics',
        bestPrice: 159900,
      };

      const mockSellers = [
        {
          id: 1,
          name: 'Amazon Retail',
          price: 159900,
          shippingCost: 0,
          totalPrice: 159900,
          rating: 4.8,
          reviewsCount: 150000,
          fulfillmentType: 'FBA',
          stockStatus: 'IN_STOCK',
          deliveryDays: 1,
          deliveryEstimate: 'Tomorrow',
          isPrime: true,
          isBuyBoxWinner: true,
        },
        {
          id: 2,
          name: 'Cloudtail India',
          price: 158500,
          shippingCost: 0,
          totalPrice: 158500,
          rating: 4.7,
          reviewsCount: 120000,
          fulfillmentType: 'FBA',
          stockStatus: 'IN_STOCK',
          deliveryDays: 2,
          deliveryEstimate: '2-3 days',
          isPrime: true,
          isBuyBoxWinner: false,
        },
        {
          id: 3,
          name: 'Appario Retail',
          price: 157000,
          shippingCost: 500,
          totalPrice: 157500,
          rating: 4.6,
          reviewsCount: 95000,
          fulfillmentType: 'FBA',
          stockStatus: 'IN_STOCK',
          deliveryDays: 3,
          deliveryEstimate: '3-4 days',
          isPrime: true,
          isBuyBoxWinner: false,
        },
        {
          id: 4,
          name: 'RetailNet',
          price: 156000,
          shippingCost: 1000,
          totalPrice: 157000,
          rating: 4.5,
          reviewsCount: 80000,
          fulfillmentType: 'FBM',
          stockStatus: 'IN_STOCK',
          deliveryDays: 5,
          deliveryEstimate: '5-7 days',
          isPrime: false,
          isBuyBoxWinner: false,
        },
      ];

      setProduct(mockProduct);
      setSellers(mockSellers);
    } catch (error) {
      console.error('Error loading product:', error);
    } finally {
      setLoading(false);
      setScraping(false);
    }
  };

  const sortedSellers = [...sellers].sort((a, b) => {
    switch (sortBy) {
      case 'totalPrice':
        return a.totalPrice - b.totalPrice;
      case 'rating':
        return b.rating - a.rating;
      case 'delivery':
        return a.deliveryDays - b.deliveryDays;
      case 'reviews':
        return b.reviewsCount - a.reviewsCount;
      default:
        return 0;
    }
  });

  const calculateSellerScore = (seller: any) => {
    // Weighted scoring for seller ranking
    const priceScore = (1 - (seller.totalPrice / 200000)) * 100; // Lower price = higher score
    const ratingScore = seller.rating * 20; // Max 100
    const reviewsScore = Math.min(seller.reviewsCount / 10000, 10) * 10; // Max 100
    const deliveryScore = Math.max(0, (7 - seller.deliveryDays) / 7) * 100; // Faster delivery = higher score
    const fulfillmentBonus = seller.fulfillmentType === 'FBA' ? 10 : 0;
    
    return (priceScore * 0.4) + (ratingScore * 0.25) + (reviewsScore * 0.15) + (deliveryScore * 0.15) + fulfillmentBonus;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-md p-8 max-w-md w-full">
          <div className="flex flex-col items-center">
            <Loader2 size={64} className="animate-spin text-[#E47911] mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              {scraping ? 'Fetching Real Data from Amazon...' : 'Loading...'}
            </h3>
            {scraping && (
              <div className="flex items-center space-x-2 text-gray-600 mb-4">
                <Clock size={18} />
                <span className="text-lg font-medium">{elapsedTime}s</span>
              </div>
            )}
            <p className="text-gray-600 text-center">
              {scraping 
                ? 'We are scraping the latest prices and seller information from Amazon. This may take 30-60 seconds.'
                : 'Please wait while we load the product details.'}
            </p>
            {scraping && (
              <div className="mt-6 w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-[#E47911] h-2 rounded-full transition-all duration-1000"
                  style={{ width: `${Math.min((elapsedTime / 60) * 100, 100)}%` }}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600 text-lg">Product not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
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
                <ShoppingCart size={20} />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Back Button */}
        <Link href="/" className="inline-flex items-center text-[#E47911] hover:text-[#D47911] mb-6 transition">
          <ArrowLeft size={20} className="mr-2" />
          Back to Search
        </Link>

        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          {/* Image Gallery */}
          <div>
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="aspect-square bg-gray-100 relative">
                <img
                  src={product.images[selectedImage]}
                  alt={product.title}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex gap-2 p-4 overflow-x-auto">
                {product.images.map((image: string, index: number) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition ${
                      selectedImage === index ? 'border-[#E47911]' : 'border-gray-200'
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.title} ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Product Info */}
          <div>
            <div className="bg-white rounded-lg shadow-md p-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">{product.title}</h1>
              <div className="flex items-center space-x-2 mb-4">
                <div className="flex items-center bg-[#E47911] text-white px-2 py-1 rounded">
                  <Star size={16} className="fill-current" />
                  <span className="ml-1 font-semibold">{product.rating}</span>
                </div>
                <span className="text-gray-600">({product.reviewsCount.toLocaleString()} reviews)</span>
              </div>
              
              <p className="text-gray-700 mb-6">{product.description}</p>

              <div className="space-y-3 mb-6">
                <div className="flex items-center text-gray-700">
                  <Truck size={18} className="mr-2" />
                  <span>Free delivery on eligible orders</span>
                </div>
                <div className="flex items-center text-gray-700">
                  <Shield size={18} className="mr-2" />
                  <span>1 year manufacturer warranty</span>
                </div>
              </div>

              <div className="border-t pt-6">
                <div className="flex items-baseline gap-4 mb-4">
                  <span className="text-3xl font-bold text-[#B12704]">₹{product.bestPrice.toLocaleString()}</span>
                  <span className="text-sm text-gray-600">Best Price</span>
                </div>
                <button className="w-full bg-[#E47911] hover:bg-[#D47911] text-white py-3 rounded-lg font-semibold transition">
                  Buy Now at Best Price
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Seller Comparison Table */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
            <h2 className="text-xl font-bold text-gray-900">All Sellers</h2>
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600">Sort by:</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#E47911]"
              >
                <option value="totalPrice">Price (Low to High)</option>
                <option value="rating">Rating (High to Low)</option>
                <option value="delivery">Delivery Speed</option>
                <option value="reviews">Reviews Count</option>
              </select>
            </div>
          </div>

          {/* Mobile Card Layout */}
          <div className="sm:hidden space-y-4">
            {sortedSellers.map((seller) => (
              <div key={seller.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{seller.name}</span>
                    {seller.isBuyBoxWinner && (
                      <span className="bg-[#E47911] text-white text-xs px-2 py-1 rounded-full">Buy Box</span>
                    )}
                    {seller.isPrime && (
                      <span className="bg-blue-600 text-white text-xs px-2 py-1 rounded-full">Prime</span>
                    )}
                  </div>
                  <span className="font-bold text-[#B12704]">₹{seller.totalPrice.toLocaleString()}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-gray-600">Price: </span>
                    <span className="font-medium">₹{seller.price.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Shipping: </span>
                    <span className="font-medium">{seller.shippingCost === 0 ? 'Free' : `₹${seller.shippingCost}`}</span>
                  </div>
                  <div className="flex items-center">
                    <Star size={12} className="fill-[#E47911] text-[#E47911] mr-1" />
                    <span className="font-medium">{seller.rating}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Delivery: </span>
                    <span className="font-medium">{seller.deliveryEstimate}</span>
                  </div>
                  <div>
                    <span className={`px-2 py-1 rounded text-xs ${
                      seller.stockStatus === 'IN_STOCK' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {seller.stockStatus === 'IN_STOCK' ? 'In Stock' : 'Limited'}
                    </span>
                  </div>
                  <div>
                    <span className={`px-2 py-1 rounded text-xs ${
                      seller.fulfillmentType === 'FBA' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {seller.fulfillmentType}
                    </span>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-gray-200 flex justify-between items-center">
                  <span className="text-sm text-gray-600">Score: <span className="font-medium text-[#E47911]">{calculateSellerScore(seller).toFixed(1)}</span></span>
                  <button className="bg-[#E47911] hover:bg-[#D47911] text-white px-4 py-2 rounded-lg text-sm font-medium transition">
                    Buy Now
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table Layout */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Seller</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Price</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Shipping</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Total</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Rating</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Delivery</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Stock</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Fulfillment</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Score</th>
                </tr>
              </thead>
              <tbody>
                {sortedSellers.map((seller) => (
                  <tr key={seller.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{seller.name}</span>
                        {seller.isBuyBoxWinner && (
                          <span className="bg-[#E47911] text-white text-xs px-2 py-1 rounded-full">Buy Box</span>
                        )}
                        {seller.isPrime && (
                          <span className="bg-blue-600 text-white text-xs px-2 py-1 rounded-full">Prime</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-tabular-nums">₹{seller.price.toLocaleString()}</td>
                    <td className="py-3 px-4 text-tabular-nums">{seller.shippingCost === 0 ? 'Free' : `₹${seller.shippingCost}`}</td>
                    <td className="py-3 px-4 text-tabular-nums font-bold text-[#B12704]">₹{seller.totalPrice.toLocaleString()}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center">
                        <Star size={14} className="fill-[#E47911] text-[#E47911] mr-1" />
                        {seller.rating}
                      </div>
                    </td>
                    <td className="py-3 px-4">{seller.deliveryEstimate}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded text-sm ${
                        seller.stockStatus === 'IN_STOCK' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {seller.stockStatus === 'IN_STOCK' ? 'In Stock' : 'Limited'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded text-sm ${
                        seller.fulfillmentType === 'FBA' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {seller.fulfillmentType}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-[#E47911]">{calculateSellerScore(seller).toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
