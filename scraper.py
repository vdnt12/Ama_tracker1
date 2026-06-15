import asyncio
import warnings
import re
import json
import argparse
from datetime import datetime
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from webdriver_manager.chrome import ChromeDriverManager
from bs4 import BeautifulSoup
import time
import random

warnings.filterwarnings("ignore")


def jitter(base: float, variance: float = 1.0) -> float:
    return base + random.uniform(0, variance)


async def get_product_details(driver, asin: str, pin_code: str) -> dict:
    """Extract product details (title, image, description, rating, reviews) from Amazon product page."""
    url = f"https://www.amazon.in/dp/{asin}?th=1&psc=1"
    print(f"  Loading product page: {url}")
    driver.get(url)
    
    await asyncio.sleep(jitter(3, 1))

    html = driver.page_source
    soup = BeautifulSoup(html, "lxml")

    # Extract title
    title_el = soup.find("span", id="productTitle") or soup.find("h1", id="title")
    title = title_el.get_text(strip=True) if title_el else "Unknown Product"

    # Extract main image
    img_el = soup.find("img", id="landingImage") or soup.find("img", id="imgBlkFront")
    image_url = img_el.get("src") if img_el else None

    # Extract all images from gallery
    images = []
    if image_url:
        images.append(image_url)
    alt_images = soup.find_all("img", class_="a-dynamic-image")
    for img in alt_images:
        src = img.get("src") or img.get("data-src")
        if src and src not in images:
            images.append(src)

    # Extract brand
    brand_el = soup.find("a", id="bylineInfo") or soup.find("span", id="brand")
    brand = brand_el.get_text(strip=True).replace("Brand: ", "") if brand_el else "Unknown"

    # Extract rating
    rating_el = soup.find("span", class_="a-icon-alt") or soup.find("span", id="acrPopover")
    rating = None
    if rating_el:
        rating_text = rating_el.get_text(strip=True)
        m = re.search(r"([\d.]+)", rating_text)
        if m:
            rating = float(m.group(1))

    # Extract reviews count
    reviews_el = soup.find("span", id="acrCustomerReviewText") or soup.find("span", id="reviewCountText")
    reviews_count = None
    if reviews_el:
        reviews_text = reviews_el.get_text(strip=True)
        m = re.search(r"([\d,]+)", reviews_text.replace(",", ""))
        if m:
            reviews_count = int(m.group(1))

    # Extract description
    desc_el = soup.find("div", id="productDescription") or soup.find("div", id="feature-bullets")
    description = desc_el.get_text(strip=True) if desc_el else ""

    # Extract category
    cat_el = soup.find("a", class_="a-link-normal a-color-normal")
    category = cat_el.get_text(strip=True) if cat_el else "Electronics"

    return {
        "asin": asin,
        "title": title,
        "image": image_url,
        "images": images,
        "brand": brand,
        "rating": rating,
        "reviews_count": reviews_count,
        "description": description,
        "category": category,
        "scraped_at": datetime.utcnow().isoformat(),
    }


async def get_buybox_seller(driver, asin: str, pin_code: str) -> dict:
    url = f"https://www.amazon.in/dp/{asin}?th=1&psc=1"
    driver.get(url)
    
    await asyncio.sleep(jitter(3, 1))

    html = driver.page_source
    soup = BeautifulSoup(html, "lxml")

    seller_el = (
        soup.find("a", id="sellerProfileTriggerId") or
        soup.find("a", {"data-csa-c-element-id": "merchant-name"})
    )
    seller_name = seller_el.get_text(strip=True) if seller_el else "Amazon"
    seller_id = None
    if seller_el:
        m = re.search(r"seller=([A-Z0-9]+)", seller_el.get("href", ""))
        if m:
            seller_id = m.group(1)

    price = None
    block = (
        soup.find("div", id="corePriceDisplay_desktop_feature_div") or
        soup.find("div", id="apex_desktop") or soup
    )
    pw = block.find("span", class_="a-price-whole")
    pf = block.find("span", class_="a-price-fraction")
    if pw:
        w = pw.get_text(strip=True).replace(",", "").rstrip(".")
        f = pf.get_text(strip=True) if pf else "00"
        try:
            price = float(f"{w}.{f}")
        except ValueError:
            pass

    # FBA detection
    buybox_scope = (
        soup.find("div", id="rightCol") or
        soup.find("div", id="buyBoxAccordion") or
        soup.find("div", id="desktop_buybox") or
        soup.find("div", id="ppd") or
        soup
    )

    merchant_info = buybox_scope.find("div", id="merchant-info")
    tabular_buybox = buybox_scope.find("div", id="tabular-buybox")
    buybox_text = ""
    if merchant_info:
        buybox_text += merchant_info.get_text(strip=True) + " "
    if tabular_buybox:
        buybox_text += tabular_buybox.get_text(strip=True) + " "

    fba_pattern = (
        r"Fulfilled\s+by\s+Amazon|Ships\s+from\s+Amazon"
        r"|Dispatched\s+from\s+Amazon|Delivered\s+by\s+Amazon"
        r"|Amazon\s+Logistics"
    )
    non_fba_pattern = r"Sold\s+and\s+shipped\s+by|Seller\s+ships"

    if re.search(fba_pattern, buybox_text, re.I):
        is_fba = True
    elif re.search(non_fba_pattern, buybox_text, re.I):
        is_fba = False
    else:
        is_fba = None

    avail = soup.find("div", id="availability")
    av_text = avail.get_text(strip=True).lower() if avail else ""
    stock = ("out_of_stock" if "out of stock" in av_text else
            "low_stock" if "only" in av_text else "in_stock")

    return {
        "asin": asin,
        "pin_code": pin_code,
        "seller_name": seller_name,
        "seller_id": seller_id,
        "price": price,
        "shipping": "FREE",
        "is_fba": is_fba,
        "seller_rating": None,
        "stock": stock,
        "is_buybox": True,
        "scraped_at": datetime.utcnow().isoformat(),
    }


async def scrape_complete_product_data(asin: str, pin_code: str = "600001") -> dict:
    """Scrape complete product data including product details and buybox seller."""
    chrome_options = Options()
    chrome_options.add_argument("--headless")
    chrome_options.add_argument("--no-sandbox")
    chrome_options.add_argument("--disable-dev-shm-usage")
    chrome_options.add_argument("--disable-gpu")
    chrome_options.add_argument("--window-size=1920,1080")
    chrome_options.add_argument("--lang=en-IN")
    chrome_options.add_argument("--disable-blink-features=AutomationControlled")
    
    service = Service(ChromeDriverManager().install())
    driver = webdriver.Chrome(service=service, options=chrome_options)
    
    try:
        print("\nFetching product details...")
        product_details = await get_product_details(driver, asin, pin_code)
        print(f"  Product: {product_details['title']}")
        print(f"  Brand: {product_details['brand']}")
        print(f"  Rating: {product_details['rating']}")
        print(f"  Images: {len(product_details['images'])}")

        print("\nFetching Buy Box...")
        buybox = await get_buybox_seller(driver, asin, pin_code)
        p = f"₹{buybox['price']:.2f}" if buybox["price"] else "N/A"
        print(f"  Buy Box → {buybox['seller_name']} @ {p}")

        # For now, just return buybox as the only seller
        # In production, you would implement the full seller scraping logic
        sellers = [buybox] if buybox["price"] else []

        return {
            "product": product_details,
            "sellers": sellers,
        }
    finally:
        driver.quit()


async def main():
    parser = argparse.ArgumentParser(description="Amazon product scraper using Selenium")
    parser.add_argument(
        "--asin",
        type=str,
        help="Single ASIN to scrape (outputs JSON for backend integration)",
    )
    parser.add_argument(
        "--pin",
        type=str,
        default="600001",
        help="PIN code for location (default: 600001)",
    )
    args = parser.parse_args()

    if not args.asin:
        parser.error("--asin is required")

    print(f"\n=== Scraping ASIN: {args.asin} ===")
    data = await scrape_complete_product_data(args.asin, args.pin)
    print(f"\n✅ Scraped {len(data['sellers'])} seller(s)")
    print(json.dumps(data, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
