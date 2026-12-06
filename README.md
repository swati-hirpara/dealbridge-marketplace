# DealBridge — B2B Negotiation Marketplace (MERN Stack)

**Project Category:** Business Technology / E-Commerce / B2B Marketplace  
**Technology Stack:** MongoDB, Express.js, React.js (Vite), Node.js, JWT, Multer, Framer Motion, Custom CSS

---

## Setup & Running Locally

1. **Ensure MongoDB is running** on `mongodb://127.0.0.1:27017` (configured in `server/.env`).
2. **Install dependencies** (already installed if cloned via workspace):
   ```bash
   npm install
   npm install --prefix server
   npm install --prefix client
   ```
3. **Seed realistic B2B marketplace data** (creates 9 MongoDB collections with buyers, sellers, products, RFQs, negotiations, orders, reviews, and notifications):
   ```bash
   npm run seed
   ```
4. **Start full-stack development servers** (Express API on `:5001` + React Vite on `:5173`):
   ```bash
   npm run dev
   ```

---

## Seeded Accounts for Testing

| Role | Business / Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Buyer** | CraftWood Furniture Works (Ahmedabad) | `arjun@craftwood.in` | `Buyer@123` |
| **Buyer** | Horizon Infra Projects (Surat) | `meera@horizoninfra.in` | `Buyer@123` |
| **Seller** | Patel Steel Industries (Bhavnagar) | `rajesh@patelsteel.in` | `Seller@123` |
| **Seller** | Saurashtra Metals & Alloys (Bhavnagar) | `vikram@saurashtrametals.in` | `Seller@123` |
| **Admin** | DealBridge Platform Admin | `admin@dealbridge.in` | `Admin@123` |

---

## Implemented Modules & Pages

- **Home (`/`)**: 3D interactive deal monolith, live commodity ticker (with pause toggle), workflow comparison, featured products, verified supplier spotlight.
- **Registration & Login (`/register`, `/login`)**: Buyer/Seller onboarding with GSTIN & business profile creation + JWT authentication.
- **Marketplace & Product Details (`/products`, `/products/:id`)**: Search, category/city/price filters, multi-supplier batch RFQ selection, and RFQ modal.
- **Supplier Profile (`/suppliers/:id`)**: Business overview, verified status, 3-criteria ratings, catalog, reviews, and account reporting.
- **Quotations & Comparison (`/quotations`)**: Side-by-side supplier quote comparison (price, total cost, delivery days, rating) and quote submission.
- **Price Negotiation Studio (`/negotiations`)**: Multi-round counteroffers with slider & exact ₹ pricing, round-by-round history ledger, accept/reject, and direct bulk order conversion.
- **Orders & Reviews (`/orders`)**: 6-stage order tracker, seller progression updates, printable deal ledger, and 3-criteria buyer ratings.
- **Notifications (`/notifications`)**: Live unread badge and action deep-links.
- **Dashboards (`/buyer/dashboard`, `/seller/dashboard`, `/admin`)**: Role-specific analytics, product image uploads, admin business verification, product approval, negotiation monitoring, category CRUD, and CSV export.
