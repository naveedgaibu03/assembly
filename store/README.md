# Storefront websites

One shared engine (`store/store.js` + `store/store.css`) powers two customer websites:

- `zeeshan/`: Zeeshan Footwear, a luxury footwear and leather showroom
- `ibrahim/`: Ibrahim Traders, a wholesale grocery store (pack sizes, daily rates)

Features: hero, categories, new arrivals, offers, brands, about, store timings with live open/closed status, Google Map, a shop page with filters (category, brand, size, sort, search), product pages (sizes or packs, MRP and savings), a cart drawer, checkout (delivery or pickup, COD or UPI), and orders sent to the shop's WhatsApp with an order number. A UPI "Pay now" link is shown when a UPI ID is set. Available in English, Hindi, Urdu (RTL) and Hinglish. Works on phone and desktop.

## Editing a shop
Everything is in that shop's `config.js`:
- **Contact:** `phone`, `whatsapp` (digits with country code, e.g. `919876543210`), `upi`, `address`, `mapQuery`, `gstin`, `hours`
- **Products:** add photos with `img:'images/photo.jpg'` (put the file in the shop's `images/` folder), set `price`, `mrp`, `sizes`, `soldOut`, or `packs` for wholesale
- **Text:** hero, offer, about. Each text can be `{ en, hi, ur, hl }`

Orders are sent to WhatsApp. No server is needed.
