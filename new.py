# generating the all seller data 
import nodriver as uc
import asyncio
import warnings
import re
import csv
from bs4 import BeautifulSoup
from datetime import datetime
import random, argparse, urllib.parse

warnings.filterwarnings("ignore")


def jitter(base: float, variance: float = 1.0) -> float:
    return base + random.uniform(0, variance)


async def wait_for(page, selector: str, timeout: int = 15) -> bool:
    for _ in range(timeout):
        try:
            el = await page.find(selector, timeout=1)
            if el:
                return True
        except Exception:
            pass
        await asyncio.sleep(1)
    return False


async def is_real_page(page) -> bool:
    html = await page.get_content()
    return "<title>" in html and ("amazon" in html.lower())


async def set_pin(browser, pin_code: str):
    try:
        page = await browser.get("https://www.amazon.in")
        await asyncio.sleep(jitter(5, 2))
        await wait_for(page, "#nav-global-location-popover-link", timeout=15)
        btn = await page.find("#nav-global-location-popover-link")
        await btn.click()
        await asyncio.sleep(jitter(2, 1))
        inp = await page.find("#GLUXZipUpdateInput")
        await inp.clear_input()
        for ch in pin_code:
            await inp.send_keys(ch)
            await asyncio.sleep(random.uniform(0.05, 0.15))
        await asyncio.sleep(jitter(1, 0.5))
        apply = await page.find("#GLUXZipUpdate input[type=submit]")
        await apply.click()
        await asyncio.sleep(jitter(4, 1))
        print(f"  ✅ PIN set: {pin_code}")
    except Exception as e:
        print(f"  ⚠️  PIN skipped ({e})")


async def get_asin_from_name(product_name: str) -> str | None:
    """Search Amazon for the product name and return the ASIN of the first result.
    Returns None if no ASIN could be extracted.
    """
    browser = None
    try:
        browser = await uc.start(
            browser_args=[
                "--window-size=1920,1080",
                "--lang=en-IN",
                "--disable-blink-features=AutomationControlled",
            ]
        )
        query = urllib.parse.quote(product_name)
        url = f"https://www.amazon.in/s?k={query}"
        page = await browser.get(url)
        await asyncio.sleep(jitter(3, 1))
        
        content = await page.get_content()
        soup = BeautifulSoup(content, "html.parser")
        
        # Look for data-asin attribute on search results
        results = soup.find_all("div", {"data-asin": True})
        for res in results:
            asin = res.get("data-asin")
            if asin and len(asin) == 10:
                return asin
        return None
    except Exception:
        return None
    finally:
        if browser is not None:
            try:
                await browser.stop()
            except Exception as e:
                print(f"⚠️  Failed to stop browser: {e}")


def _parse_offer_block(offer, asin: str, pin_code: str) -> dict | None:
    seller_name = None
    seller_id   = None

    # ✅ PRIMARY: use the dedicated soldBy div — always correct, never ambiguous
    sold_by_div = offer.find("div", id="aod-offer-soldBy")
    if sold_by_div:
        a = sold_by_div.find("a", href=re.compile(r"/gp/aag/main"))
        if a and a.get_text(strip=True):
            seller_name = a.get_text(strip=True)
            m = re.search(r"seller=([A-Z0-9]+)", a.get("href", ""))
            if m:
                seller_id = m.group(1)

    # FALLBACK: legacy selectors for non-AOD pages (offer-listing, etc.)
    if not seller_name:
        for sel in [
            lambda o: o.find("a", id="sellerProfileTriggerId"),
            lambda o: o.find("span", class_="mbcMerchantName"),
            # ⚠️  Do NOT use href=re.compile(r"seller=") — also matches shipping Details links
            lambda o: o.find("a", href=re.compile(r"/gp/aag/main")),
            lambda o: o.find("span", attrs={"id": re.compile(r"soldBy")}),
        ]:
            el = sel(offer)
            if el and el.get_text(strip=True):
                seller_name = el.get_text(strip=True)
                href = el.get("href", "") if el.name == "a" else ""
                m = re.search(r"seller=([A-Z0-9]+)", href)
                if m:
                    seller_id = m.group(1)
                break

    if not seller_name or not seller_name.strip():
        seller_name = "Unknown"

    price = None
    price_el = (
        offer.find("span", class_="a-price") or
        offer.find("span", class_="aod-price") or
        offer.find("span", class_="olpOfferPrice")
    )
    if price_el:
        whole = price_el.find("span", class_="a-price-whole")
        frac  = price_el.find("span", class_="a-price-fraction")
        if whole:
            w = whole.get_text(strip=True).replace(",", "").rstrip(".")
            f = frac.get_text(strip=True) if frac else "00"
            try:
                price = float(f"{w}.{f}")
            except ValueError:
                pass
        if not price:
            raw = re.sub(r"[^\d.]", "", price_el.get_text().replace(",", ""))
            try:
                price = float(raw) if raw else None
            except ValueError:
                pass

    if not price:
        return None

    shipping = "FREE"
    ship_el = offer.find("span", class_="olpShippingPrice")
    if ship_el:
        t = ship_el.get_text(strip=True)
        shipping = "FREE" if "free" in t.lower() else t

    text = offer.get_text()

    # ✅ FBA detection — tri-state: True / False / None (unknown)
    # Check BOTH shipsFrom and soldBy divs — Amazon.in puts fulfillment
    # info in different spots depending on the page layout.
    is_fba = None  # default: unknown

    ships_from_div = offer.find("div", id="aod-offer-shipsFrom")
    ships_from_text = ships_from_div.get_text(" ", strip=True) if ships_from_div else ""

    # Also check the soldBy div — on Amazon.in, FBA shows as:
    #   "Sold by <seller>" + "Fulfilled by Amazon" in the same block
    sold_by_div = offer.find("div", id="aod-offer-soldBy")
    sold_by_text = sold_by_div.get_text(" ", strip=True) if sold_by_div else ""

    combined_fulfillment = f"{ships_from_text} {sold_by_text}"

    print(f"    [FBA DEBUG] shipsFrom: {ships_from_text!r}")
    print(f"    [FBA DEBUG] soldBy:    {sold_by_text!r}")

    if ships_from_text or sold_by_text:
        # We have fulfillment info — check for Amazon keywords
        fba_pattern = (
            r"Fulfilled\s+by\s+Amazon|Amazon\s+Fulfilled"
            r"|Ships\s+from\s+Amazon|Shipped\s+by\s+Amazon"
            r"|Dispatched\s+from\s+Amazon|Amazon\s+Logistics"
            r"|Delivered\s+by\s+Amazon"
            r"|amazon\.in\s+warehouses|amazon\.com\s+warehouses"
        )
        # shipsFrom containing just "Amazon" also means FBA
        if re.search(fba_pattern, combined_fulfillment, re.I):
            is_fba = True
        elif ships_from_text and re.search(r"\bAmazon\b", ships_from_text, re.I):
            is_fba = True
        else:
            is_fba = False  # fulfillment info present but NOT Amazon → explicitly not FBA
    else:
        # No fulfillment divs — try full text fallback (non-AOD pages)
        fba_match = re.search(
            r"Fulfilled by Amazon|Amazon Fulfilled|Ships from Amazon|Shipped by Amazon"
            r"|Dispatched from Amazon|Amazon Logistics"
            r"|amazon\.in warehouses|amazon\.com warehouses",
            text, re.I
        )
        if fba_match:
            is_fba = True
        # else stays None (unknown)

    seller_rating = None
    m = re.search(r"([\d.]+)\s*%", text)
    if m:
        seller_rating = float(m.group(1))

    t_low = text.lower()
    stock = ("out_of_stock" if "out of stock" in t_low else
             "low_stock"    if re.search(r"only \d+ left", t_low) else
             "in_stock")

    return {
        "asin": asin, "pin_code": pin_code,
        "seller_name": seller_name, "seller_id": seller_id,
        "price": price, "shipping": shipping,
        "is_fba": is_fba, "seller_rating": seller_rating,
        "stock": stock, "is_buybox": False,
        "scraped_at": datetime.utcnow().isoformat(),
    }


async def _scroll_aod_panel(page, max_scrolls: int = 12):
    """Scroll the AOD (All Offers Display) panel to force lazy-loaded offers
    into the DOM. Amazon only renders ~3–4 offers initially; the rest load
    on scroll.  We scroll incrementally, checking for new offer counts."""
    prev_count = 0
    for i in range(max_scrolls):
        count = await page.evaluate(
            "document.querySelectorAll('#aod-offer').length"
        )
        if count and count == prev_count and i > 2:
            break  # no new offers appeared after scrolling
        prev_count = count

        # Scroll the AOD container (or fallback to window)
        await page.evaluate("""
            (() => {
                const panel = document.querySelector('#aod-offer-list')
                             || document.querySelector('#all-offers-display')
                             || document.querySelector('#aod-container');
                if (panel) {
                    panel.scrollTop += 600;
                } else {
                    window.scrollBy(0, 600);
                }
            })()
        """)
        await asyncio.sleep(jitter(1.2, 0.5))
    final = await page.evaluate(
        "document.querySelectorAll('#aod-offer').length"
    )
    print(f"  [A] After scrolling: {final} offer(s) in DOM")


async def scrape_via_panel_click(browser, asin: str, pin_code: str) -> list[dict]:
    sellers = []
    url = f"https://www.amazon.in/dp/{asin}?th=1&psc=1"
    print(f"  [A] Loading: {url}")
    page = await browser.get(url)

    print("  [A] Waiting for page to fully load...")
    real = False
    for _ in range(20):
        await asyncio.sleep(1)
        if await is_real_page(page):
            html = await page.get_content()
            if "productTitle" in html or "a-price-whole" in html:
                real = True
                break

    if not real:
        print("  [A] ⚠️  Page looks like a bot block — skipping panel click")
        return []

    await asyncio.sleep(jitter(3, 1))

    clicked = False
    for sel in [
        "#buybox-see-all-buying-choices",
        "#aod-ingress-link",
        "a[href*='offer-listing']",
        "#olpLinkWidget_feature_div a",
        ".olp-padding-right a",
        "a[href*='gp/aod']",
        "[data-action='show-all-offers-display']",
    ]:
        try:
            btn = await page.find(sel, timeout=2)
            await btn.click()
            await asyncio.sleep(jitter(5, 2))
            clicked = True
            print(f"  [A] Clicked: {sel}")
            break
        except Exception:
            continue

    if not clicked:
        print("  [A] No 'See all buying options' button found")

    # ✅ FIX 1: Scroll the AOD panel to force lazy-loaded offers into the DOM
    await _scroll_aod_panel(page)
    await asyncio.sleep(jitter(1, 0.5))

    html = await page.get_content()
    soup = BeautifulSoup(html, "lxml")

    # ✅ FIX 2: Also grab the "pinned" / featured offer at the top of the AOD panel
    #    Amazon uses id="aod-pinned-offer" for Buy Box / featured seller — this is
    #    a completely separate element from the regular id="aod-offer" blocks.
    pinned = soup.find("div", id="aod-pinned-offer")
    offers = soup.find_all("div", id="aod-offer")
    if not offers:
        container = soup.find("div", id="aod-offer-list")
        if container:
            offers = container.find_all("div", id="aod-offer")

    all_offer_blocks = []
    if pinned:
        all_offer_blocks.append(pinned)
        print(f"  [A] Found pinned offer + {len(offers)} regular offer blocks")
    else:
        print(f"  [A] Found {len(offers)} offer blocks (no pinned offer)")
    all_offer_blocks.extend(offers)

    for idx, offer in enumerate(all_offer_blocks):
        data = _parse_offer_block(offer, asin, pin_code)
        if data:
            sellers.append(data)
        else:
            # ✅ FIX 3: Log when an offer block is skipped
            snippet = offer.get_text(" ", strip=True)[:120]
            print(f"  [A] ⚠️  Offer block #{idx} skipped (no price?) — {snippet}")

    return sellers


async def scrape_via_offer_listing(browser, asin: str, pin_code: str) -> list[dict]:
    sellers  = []
    page_num = 1

    while True:
        url = (
            f"https://www.amazon.in/gp/offer-listing/{asin}"
            f"?startIndex={(page_num - 1) * 10}&condition=new"
        )
        print(f"  [B] Page {page_num}: {url}")
        page = await browser.get(url)

        for _ in range(15):
            await asyncio.sleep(1)
            html = await page.get_content()
            if "olpOffer" in html or "aod-offer" in html:
                break
        else:
            html = await page.get_content()

        soup = BeautifulSoup(html, "lxml")

        # ✅ FIX: was re.compile(r"^aod-offer-\d+$") which matched sub-divs
        #         (aod-offer-price, aod-offer-heading, etc.) instead of the
        #         full offer container.  Use exact id="aod-offer" instead.
        offers = (
            soup.find_all("div", class_="olpOffer") or
            soup.find_all("div", id="aod-offer")
        )

        print(f"  [B] Found {len(offers)} offers on page {page_num}")
        if not offers:
            if page_num == 1:
                print("  [B][DEBUG] Page snippet (first 1500 chars):")
                print(html[:1500])
            break

        for offer in offers:
            data = _parse_offer_block(offer, asin, pin_code)
            if data:
                sellers.append(data)

        next_li = soup.find("li", class_="a-last")
        if not next_li or "a-disabled" in next_li.get("class", []):
            break
        page_num += 1
        await asyncio.sleep(jitter(3, 1))

    return sellers


async def get_product_details(browser, asin: str, pin_code: str) -> dict:
    """Extract product details (title, image, description, rating, reviews) from Amazon product page."""
    page = await browser.get(f"https://www.amazon.in/dp/{asin}?th=1&psc=1")

    for _ in range(20):
        await asyncio.sleep(1)
        html = await page.get_content()
        if "productTitle" in html or "a-price-whole" in html:
            break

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


async def get_buybox_seller(browser, asin: str, pin_code: str) -> dict:
    page = await browser.get(f"https://www.amazon.in/dp/{asin}?th=1&psc=1")

    for _ in range(20):
        await asyncio.sleep(1)
        html = await page.get_content()
        if "productTitle" in html or "a-price-whole" in html:
            break

    soup = BeautifulSoup(html, "lxml")

    seller_el = (
        soup.find("a", id="sellerProfileTriggerId") or
        soup.find("a", {"data-csa-c-element-id": "merchant-name"})
    )
    seller_name = seller_el.get_text(strip=True) if seller_el else "Amazon"
    seller_id   = None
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

    # ✅ FBA detection — tri-state, scoped to buybox area only
    # Scope to the right column / buybox to avoid matching "Amazon" in header/footer
    buybox_scope = (
        soup.find("div", id="rightCol") or
        soup.find("div", id="buyBoxAccordion") or
        soup.find("div", id="desktop_buybox") or
        soup.find("div", id="ppd") or
        soup  # absolute fallback
    )

    # Grab fulfillment-specific text from merchant-info / tabular-buybox
    merchant_info = buybox_scope.find("div", id="merchant-info")
    tabular_buybox = buybox_scope.find("div", id="tabular-buybox")
    buybox_text = ""
    if merchant_info:
        buybox_text += merchant_info.get_text(strip=True) + " "
    if tabular_buybox:
        buybox_text += tabular_buybox.get_text(strip=True) + " "

    mi_debug = repr(merchant_info.get_text(strip=True)) if merchant_info else "NOT FOUND"
    tb_debug = repr(tabular_buybox.get_text(strip=True)[:120]) if tabular_buybox else "NOT FOUND"
    print(f"  [BUYBOX FBA DEBUG] merchant-info: {mi_debug}")
    print(f"  [BUYBOX FBA DEBUG] tabular-buybox: {tb_debug}")

    # Check for well-known FBA element IDs first
    fba_element = (
        buybox_scope.find(id="SSOFBAtext") or
        buybox_scope.find(id="fulfilledByThirdParty") or
        buybox_scope.find(id="buybox-fulfillment") or
        buybox_scope.find("span", class_=re.compile(r"fba", re.I))
    )

    fba_pattern = (
        r"Fulfilled\s+by\s+Amazon|Ships\s+from\s+Amazon"
        r"|Dispatched\s+from\s+Amazon|Delivered\s+by\s+Amazon"
        r"|Amazon\s+Logistics"
    )
    non_fba_pattern = r"Sold\s+and\s+shipped\s+by|Seller\s+ships"

    if fba_element:
        is_fba = True
    elif re.search(fba_pattern, buybox_text, re.I):
        is_fba = True
    elif re.search(non_fba_pattern, buybox_text, re.I):
        is_fba = False
    elif buybox_text.strip():
        # There's fulfillment text but no FBA keywords → not FBA
        is_fba = False
    else:
        is_fba = None  # no fulfillment info found at all
    avail   = soup.find("div", id="availability")
    av_text = avail.get_text(strip=True).lower() if avail else ""
    stock   = ("out_of_stock" if "out of stock" in av_text else
               "low_stock"    if "only" in av_text else "in_stock")

    return {
        "asin": asin, "pin_code": pin_code,
        "seller_name": seller_name, "seller_id": seller_id,
        "price": price, "shipping": "FREE",
        "is_fba": is_fba, "seller_rating": None,
        "stock": stock, "is_buybox": True,
        "scraped_at": datetime.utcnow().isoformat(),
    }


def _fba_key(is_fba):
    """Normalise is_fba to a dedup bucket: 'fba', 'fbm', or 'unk'."""
    if is_fba is True:
        return "fba"
    elif is_fba is False:
        return "fbm"
    return "unk"


def _dedup(sellers):
    """De-duplicate sellers, but keep FBA and FBM offers from the same seller
    as *separate* rows — they are genuinely different offers at different
    prices.  Only merge when the fulfillment type is the same (or unknown)."""
    # Key: (normalised_name, fba_bucket)  or  (seller_id, fba_bucket)
    seen, result = {}, []

    for s in sellers:
        sid   = s["seller_id"]
        name  = s["seller_name"].strip().lower()
        fbk   = _fba_key(s["is_fba"])

        # Try to find an existing entry that matches on identity + fulfillment
        idx = None

        # 1. Exact match: same seller_id + same FBA bucket
        if sid:
            idx = seen.get((sid, fbk))
            # Also merge if existing is "unk" (unknown FBA)
            if idx is None:
                idx = seen.get((sid, "unk"))
            # Or if THIS one is unknown, merge into a known bucket
            if idx is None and fbk == "unk":
                idx = seen.get((sid, "fba")) or seen.get((sid, "fbm"))

        # 2. Fallback: same name + same FBA bucket
        if idx is None:
            idx = seen.get((name, fbk))
            if idx is None:
                idx = seen.get((name, "unk"))
            if idx is None and fbk == "unk":
                idx = seen.get((name, "fba")) or seen.get((name, "fbm"))

        if idx is not None:
            ex = result[idx]
            # Merge: prefer a known FBA value over None
            merged_fba = ex["is_fba"] if s["is_fba"] is None else s["is_fba"]
            if (s["is_buybox"] and not ex["is_buybox"]) or \
               (s["seller_id"] and not ex["seller_id"]) or \
               (s["price"] and ex["price"] and s["price"] < ex["price"]):
                s["is_buybox"] = s["is_buybox"] or ex["is_buybox"]
                s["is_fba"] = merged_fba
                result[idx] = s
            else:
                ex["is_fba"] = merged_fba
                ex["is_buybox"] = ex["is_buybox"] or s["is_buybox"]
            # Update lookup keys for the winning entry
            winner = result[idx]
            wfbk = _fba_key(winner["is_fba"])
            wsid = winner["seller_id"]
            wname = winner["seller_name"].strip().lower()
            if wsid:
                seen[(wsid, wfbk)] = idx
            seen[(wname, wfbk)] = idx
        else:
            i = len(result)
            result.append(s)
            if sid:
                seen[(sid, fbk)] = i
            seen[(name, fbk)] = i

    removed = len(sellers) - len(result)
    if removed:
        print(f"  🧹 Removed {removed} duplicate(s) → {len(result)} unique sellers")
    return result


async def scrape_complete_product_data(asin: str, pin_code: str = "600001") -> dict:
    """Scrape complete product data including product details and all sellers."""
    browser = await uc.start(browser_args=[
        "--window-size=1920,1080",
        "--lang=en-IN",
        "--disable-blink-features=AutomationControlled",
    ])
    try:
        print("Setting PIN...")
        await set_pin(browser, pin_code)
        await asyncio.sleep(jitter(3, 1))

        print("\nFetching product details...")
        product_details = await get_product_details(browser, asin, pin_code)
        print(f"  Product: {product_details['title']}")
        print(f"  Brand: {product_details['brand']}")
        print(f"  Rating: {product_details['rating']}")
        print(f"  Images: {len(product_details['images'])}")

        print("\n[Strategy A] Panel click...")
        sellers = await scrape_via_panel_click(browser, asin, pin_code)
        count_a = len(sellers)

        if count_a < 3:
            print(f"\n[Strategy B] Offer listing page (A found only {count_a})...")
            extra = await scrape_via_offer_listing(browser, asin, pin_code)
            print(f"  [B] Returned {len(extra)} seller(s)")
            sellers.extend(extra)
        else:
            print(f"  [A] Got {count_a} sellers — skipping Strategy B")

        print("\nFetching Buy Box...")
        buybox = await get_buybox_seller(browser, asin, pin_code)
        p = f"₹{buybox['price']:.2f}" if buybox["price"] else "N/A"
        print(f"  Buy Box → {buybox['seller_name']} @ {p}")

        for s in sellers:
            if (s["seller_id"] and s["seller_id"] == buybox["seller_id"]) or \
               (s["seller_name"].lower() == buybox["seller_name"].lower()):
                s["is_buybox"] = True

        known_ids   = {s["seller_id"] for s in sellers}
        known_names = {s["seller_name"].lower() for s in sellers}
        if buybox["seller_id"] not in known_ids and \
           buybox["seller_name"].lower() not in known_names:
            sellers.insert(0, buybox)

        sellers = _dedup(sellers)
        sellers.sort(key=lambda x: x["price"] or 99999)

        return {
            "product": product_details,
            "sellers": sellers,
        }
    finally:
        browser.stop()


async def scrape_all_data(asin: str, pin_code: str = "600001") -> list[dict]:
    browser = await uc.start(browser_args=[
        "--window-size=1920,1080",
        "--lang=en-IN",
        "--disable-blink-features=AutomationControlled",
    ])
    try:
        print("Setting PIN...")
        await set_pin(browser, pin_code)
        await asyncio.sleep(jitter(3, 1))

        print("\n[Strategy A] Panel click...")
        sellers = await scrape_via_panel_click(browser, asin, pin_code)
        count_a = len(sellers)

        # ✅ FIX 4: Always try Strategy B as a supplement, not just a fallback.
        #    The offer-listing page sometimes surfaces sellers that the AOD panel
        #    didn't load (e.g. slow lazy-load, or panel only showed top N).
        if count_a < 3:
            print(f"\n[Strategy B] Offer listing page (A found only {count_a})...")
            extra = await scrape_via_offer_listing(browser, asin, pin_code)
            print(f"  [B] Returned {len(extra)} seller(s)")
            sellers.extend(extra)
        else:
            print(f"  [A] Got {count_a} sellers — skipping Strategy B")

        print("\nFetching Buy Box...")
        buybox = await get_buybox_seller(browser, asin, pin_code)
        p = f"₹{buybox['price']:.2f}" if buybox["price"] else "N/A"
        print(f"  Buy Box → {buybox['seller_name']} @ {p}")

        for s in sellers:
            if (s["seller_id"] and s["seller_id"] == buybox["seller_id"]) or \
               (s["seller_name"].lower() == buybox["seller_name"].lower()):
                s["is_buybox"] = True

        known_ids   = {s["seller_id"] for s in sellers}
        known_names = {s["seller_name"].lower() for s in sellers}
        if buybox["seller_id"] not in known_ids and \
           buybox["seller_name"].lower() not in known_names:
            sellers.insert(0, buybox)

        sellers = _dedup(sellers)
        sellers.sort(key=lambda x: x["price"] or 99999)
        return sellers
    finally:
        browser.stop()


async def main():
    parser = argparse.ArgumentParser(description="Amazon seller scraper for multiple products and locations")
    parser.add_argument(
        "--products",
        type=str,
        help="Comma-separated list of product names to search (e.g., 'Product A,Product B')",
    )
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

    # Single ASIN mode for backend integration
    if args.asin:
        print(f"\n=== Scraping ASIN: {args.asin} ===")
        data = await scrape_complete_product_data(args.asin, args.pin)
        print(f"\n✅ Scraped {len(data['sellers'])} sellers")
        print(json.dumps(data, indent=2))
        return

    # Multi-product mode
    if not args.products:
        parser.error("--products or --asin is required")
    
    product_names = [p.strip() for p in args.products.split(",") if p.strip()]

    locations = [
        ("Chennai", "600001"),
        ("Mumbai", "400001"),
        ("Dharwad", "580001"),
        ("New Delhi", "110001"),
        ("Kolkata", "700001"),
    ]

    for product_name in product_names:
        asin = await get_asin_from_name(product_name)
        if not asin:
            print(f"⚠️ Could not find ASIN for product: {product_name}")
            continue
        print(f"\n=== Product: {product_name} | ASIN: {asin} ===")
        for city, pin in locations:
            print(f"\n{'='*62}")
            print(f"  ASIN : {asin}  |  PIN : {pin}  |  CITY : {city}")
            print(f"{'='*62}\n")
            sellers = await scrape_all_data(asin, pin)
            print(f"\n{'='*62}")
            print(f"  FOUND {len(sellers)} SELLER(S)")
            print(f"{'='*62}")
            print(f"{'#':<3} {'Seller':<28} {'Price':>9} {'Ship':>6} {'FBA':>5} {'Box':>4}  Stock")
            print("-" * 70)
            for i, s in enumerate(sellers, 1):
                pstr = f"₹{s['price']:.2f}" if s["price"] else "N/A"
                fba_label = (
                    "FBA" if s["is_fba"] is True else ("No" if s["is_fba"] is False else "N/A")
                )
                print(
                    f"{i:<3} {s['seller_name'][:27]:<28} {pstr:>9} "
                    f"{str(s['shipping'])[:6]:>6} {fba_label:>5} "
                    f"{'★' if s['is_buybox'] else '':>4}  {s['stock']}"
                )
            buybox_s = next((s for s in sellers if s["is_buybox"]), None)
            cheapest = sellers[0] if sellers else None
            print(f"\n{'='*62}")
            if buybox_s:
                p = f"₹{buybox_s['price']:.2f}" if buybox_s["price"] else "N/A"
                print(f"  Buy Box  : {buybox_s['seller_name']} @ {p}")
            if cheapest and not cheapest.get("is_buybox"):
                p = f"₹{cheapest['price']:.2f}" if cheapest["price"] else "N/A"
                print(f"  Cheapest : {cheapest['seller_name']} @ {p}")
                if buybox_s and buybox_s["price"] and cheapest["price"]:
                    print(f"  Gap      : ₹{buybox_s['price'] - cheapest['price']:.2f}")
            if sellers:
                safe_city = city.replace(' ', '_')
                safe_product = product_name.replace(' ', '_')
                fname = f"sellers_{asin}_{pin}_{safe_city}_{safe_product}.csv"
                with open(fname, "w", newline="", encoding="utf-8") as f:
                    w = csv.DictWriter(f, fieldnames=sellers[0].keys())
                    w.writeheader()
                    w.writerows(sellers)
                print(f"\n  ✅ Saved → {fname}")
            else:
                print("\n  ⚠️  No sellers found — Amazon may be blocking the scraper.")
                print("  Try waiting 10 minutes before running again.")


if __name__ == "__main__":
    import json
    asyncio.run(main())