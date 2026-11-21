# The Space International · Finding Rumi

A lightweight, serverless event registration system and live admin dashboard built for **Finding Rumi** by **The Space International**. Powered by vanilla HTML/CSS/JS on the frontend and Google Apps Script + Google Sheets as the backend database.

---

## ✨ Features

### Public Registration Portal
- **Responsive Event Registration:** Clean, mobile-friendly form styled with an Emerald Green & Gold aesthetic (`Amiri` & `Hind Siliguri` typography).
- **Automated Pricing Tiers:** Automatically switches between **Early Bird** and **General** pricing based on the configured deadline (`EARLY_END`).
- **Payment Tracking:** Captures sender payment number and Transaction ID (`TrxID`) for mobile financial services / bank transfers.
- **Instant Ticket & QR Generation:** Generates unique registration IDs and scannable QR codes via `api.qrserver.com`.

### Admin Dashboard (`admin.html`)
- **Passcode-Protected Access:** Lightweight session-based authentication verified against the Google Apps Script backend.
- **Live Seat & Status Counters:** Real-time tracking of seats taken vs. remaining capacity (`SEATS = 40`), along with counts for `Paid`, `Pending`, and `Rejected` registrations.
- **Real-Time Search & Filtering:** Instant filtering by guest name, phone number, email, registration ID, payment number, `TrxID`, payment status, or guest type.
- **Inline Management:**
  - Update **Guest Type** (`Early Bird`, `General`, `Invited`, etc.) and **Payment Status** directly from the table.
  - Add walk-in or invited guests manually (`+ Add guest`), automatically marking `Invited` guests as `Paid` and disabling payment fields.
  - One-click **QR Code** preview and **Delete** action with confirmation prompt.
- **Auto-Sync (Live View):** Automatically polls Google Sheets every 8 seconds in the background (pauses smartly while dropdowns are open or edits are in progress).

---

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3 (Custom Properties, Flexbox/Grid), Vanilla JavaScript (ES6+)
- **Typography:** Google Fonts (`Amiri`, `Hind Siliguri`)
- **Backend & Database:** Google Apps Script (Web App API) + Google Sheets
- **QR Code Generation:** QR Server API (`https://api.qrserver.com/`)
- **Hosting:** Static hosting (GitHub Pages, Netlify, Vercel, or Cloudflare Pages)

---

## 📂 Project Structure

```text
The-Space-International-Finding-Rumi/
├── index.html        # Public event landing & registration page
├── admin.html        # Passcode-protected registration management dashboard
├── Code.gs           # (Backend) Google Apps Script endpoints for Google Sheets
└── README.md         # Project documentation
