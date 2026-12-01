# Dukaan Khata: a shop app for wholesale kirana

A phone app for a wholesale grains, dal and daily-needs shop. It works offline, keeps its data on the phone, and needs no login or server.

**Languages:** English · हिंदी · اردو (right-to-left) · Hinglish. You can switch any time with the अ/A button.

## Features
- **Bill:** pick a customer, add items (the rate fills in automatically), enter how much was paid now, and the rest goes to udhaar. Stock goes down by itself. Send the bill on WhatsApp or print it.
- **Khata (udhaar):** every customer's balance, ledger with running balance, "Paid" entry, one-tap WhatsApp reminder, and call. Sort by highest due or oldest unpaid.
- **Stock:** quantity per item, low-stock alert, expiry alert, "+ Stock" when new goods arrive (updates buy price).
- **Rates:** today's rate list, edit prices inline, share the whole list to retailers on WhatsApp.
- **Home:** today's sales, cash received, udhaar given, total pending, this month's sales and profit, top items.
- **Backup:** download or restore a backup file from Settings.

## How to use on the phone
1. Host this folder anywhere static (for example GitHub Pages) and open the link in Chrome.
2. Chrome menu ⋮ → **Add to Home screen**. After that it opens like an app and works without internet.
3. On first open, choose the language, enter the shop name, and add products and customers. You can also load demo data to try it out.

> Data lives only in that phone's browser. Take a backup every week from Settings and keep it somewhere safe.

## Files
- `index.html`: the whole app
- `manifest.json`, `icon.svg`: installable app info
- `sw.js`: offline support
