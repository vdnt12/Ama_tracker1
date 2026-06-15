import { Injectable, Logger } from '@nestjs/common';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

interface AmazonProduct {
  asin: string;
  title: string;
  image: string;
  images: string[];
  brand: string;
  rating: number;
  reviewsCount: number;
  category: string;
  description: string;
  sellers: AmazonSeller[];
}

interface AmazonSeller {
  name: string;
  price: number;
  shippingCost: number;
  totalPrice: number;
  rating: number;
  reviewsCount: number;
  fulfillmentType: string;
  stockStatus: string;
  deliveryDays: number;
  isBuyBoxWinner: boolean;
}

@Injectable()
export class ScraperService {
  private readonly logger = new Logger(ScraperService.name);

  async fetchProductByASIN(asin: string): Promise<AmazonProduct | null> {
    this.logger.log(`Fetching product data for ASIN: ${asin}`);

    try {
      // Call Python script to scrape real Amazon data
      const { stdout, stderr } = await execAsync(
        `python3 new.py --asin ${asin} --pin 600001`,
        { cwd: '/Users/vedantkarule/Desktop/nota/Ama_tracker1' },
      );

      if (stderr) {
        this.logger.error(`Python scraper error: ${stderr}`);
      }

      const data = JSON.parse(stdout);
      return this.transformScrapedData(data);
    } catch (error) {
      this.logger.error(`Error fetching product ${asin}:`, error);
      // Fallback to mock data if scraper fails
      return this.getMockProduct(asin);
    }
  }

  async searchProducts(query: string): Promise<AmazonProduct[]> {
    this.logger.log(`Searching products for query: ${query}`);

    try {
      // For now, return mock search results
      // In production, this would use nodriver to search Amazon
      return this.getMockSearchResults(query);
    } catch (error) {
      this.logger.error(`Error searching products:`, error);
      return [];
    }
  }

  private transformScrapedData(data: any): AmazonProduct {
    const product = data.product;
    const sellers = data.sellers || [];

    return {
      asin: product.asin,
      title: product.title,
      image: product.image,
      images: product.images || [],
      brand: product.brand,
      rating: product.rating || 0,
      reviewsCount: product.reviews_count || 0,
      category: product.category,
      description: product.description,
      sellers: sellers.map((s: any) => ({
        name: s.seller_name,
        price: s.price,
        shippingCost: s.shipping === 'FREE' ? 0 : 0,
        totalPrice: s.price,
        rating: s.seller_rating || 0,
        reviewsCount: 0,
        fulfillmentType: s.is_fba ? 'FBA' : 'FBM',
        stockStatus: s.stock === 'in_stock' ? 'IN_STOCK' : s.stock === 'out_of_stock' ? 'OUT_OF_STOCK' : 'LIMITED',
        deliveryDays: 3,
        isBuyBoxWinner: s.is_buybox,
      })),
    };
  }

  private getMockProduct(asin: string): AmazonProduct {
    return {
      asin: asin,
      title: 'Apple iPhone 15 Pro Max (256 GB) - Natural Titanium',
      image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500',
      images: [
        'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500',
        'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500&h=500',
        'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500&h=500',
      ],
      brand: 'Apple',
      rating: 4.6,
      reviewsCount: 125000,
      category: 'Electronics',
      description: 'The most powerful iPhone ever with A17 Pro chip, titanium design, and advanced camera system.',
      sellers: [
        {
          name: 'Amazon Retail',
          price: 159900,
          shippingCost: 0,
          totalPrice: 159900,
          rating: 4.8,
          reviewsCount: 150000,
          fulfillmentType: 'FBA',
          stockStatus: 'IN_STOCK',
          deliveryDays: 1,
          isBuyBoxWinner: true,
        },
        {
          name: 'Cloudtail India',
          price: 158500,
          shippingCost: 0,
          totalPrice: 158500,
          rating: 4.7,
          reviewsCount: 120000,
          fulfillmentType: 'FBA',
          stockStatus: 'IN_STOCK',
          deliveryDays: 2,
          isBuyBoxWinner: false,
        },
        {
          name: 'Appario Retail',
          price: 157000,
          shippingCost: 500,
          totalPrice: 157500,
          rating: 4.6,
          reviewsCount: 95000,
          fulfillmentType: 'FBA',
          stockStatus: 'IN_STOCK',
          deliveryDays: 3,
          isBuyBoxWinner: false,
        },
        {
          name: 'RetailNet',
          price: 156000,
          shippingCost: 1000,
          totalPrice: 157000,
          rating: 4.5,
          reviewsCount: 80000,
          fulfillmentType: 'FBM',
          stockStatus: 'IN_STOCK',
          deliveryDays: 5,
          isBuyBoxWinner: false,
        },
      ],
    };
  }

  private getMockSearchResults(query: string): AmazonProduct[] {
    const mockProducts: AmazonProduct[] = [
      {
        asin: 'B0CHX1WH1X',
        title: 'Apple iPhone 15 Pro Max (256 GB) - Natural Titanium',
        image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500',
        images: ['https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500'],
        brand: 'Apple',
        rating: 4.6,
        reviewsCount: 125000,
        category: 'Electronics',
        description: 'The most powerful iPhone ever with A17 Pro chip.',
        sellers: [],
      },
      {
        asin: 'B0CHX1WH2Y',
        title: 'Apple iPhone 15 Pro (256 GB) - Blue Titanium',
        image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500',
        images: ['https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500'],
        brand: 'Apple',
        rating: 4.5,
        reviewsCount: 98000,
        category: 'Electronics',
        description: 'iPhone 15 Pro with titanium design and A17 Pro chip.',
        sellers: [],
      },
      {
        asin: 'B0CHX1WH3Z',
        title: 'Samsung Galaxy S24 Ultra (256 GB) - Titanium Black',
        image: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=500',
        images: ['https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=500'],
        brand: 'Samsung',
        rating: 4.4,
        reviewsCount: 87000,
        category: 'Electronics',
        description: 'Galaxy S24 Ultra with AI-powered features.',
        sellers: [],
      },
      {
        asin: 'B0CHX1WH4A',
        title: 'OnePlus 12 (256 GB) - Flowy Emerald',
        image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=500',
        images: ['https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=500'],
        brand: 'OnePlus',
        rating: 4.3,
        reviewsCount: 65000,
        category: 'Electronics',
        description: 'OnePlus 12 with Hasselblad camera system.',
        sellers: [],
      },
      {
        asin: 'B0CHX1WH5B',
        title: 'Google Pixel 8 Pro (256 GB) - Obsidian',
        image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=500',
        images: ['https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=500'],
        brand: 'Google',
        rating: 4.2,
        reviewsCount: 54000,
        category: 'Electronics',
        description: 'Pixel 8 Pro with Google AI and Tensor G3 chip.',
        sellers: [],
      },
    ];

    const lowerQuery = query.toLowerCase();
    return mockProducts.filter(
      (p) =>
        p.title.toLowerCase().includes(lowerQuery) ||
        p.brand.toLowerCase().includes(lowerQuery) ||
        p.asin.toLowerCase().includes(lowerQuery),
    );
  }
}
