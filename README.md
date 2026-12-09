# ELORA — E-Commerce Website

ELORA is a full-stack e-commerce web application built with Next.js, TypeScript, Tailwind CSS, and MongoDB. It provides a complete shopping experience for customers and a dedicated admin panel for managing products, orders, users, reviews, and store analytics.

## 🌐 Live Demo

**Website:** [https://elora-e-commerce-website.vercel.app/](https://elora-e-commerce-website.vercel.app/)

**GitHub Repository:** [https://github.com/ArmanKhorajiya/Elora_e-commerce_website](https://github.com/ArmanKhorajiya/Elora_e-commerce_website)

---

## 📸 Screenshots

### Homepage
![ELORA Homepage](./screenshots/homepage.png.png)

### Products Page
![Products Page](./screenshots/products.png.png)

### Product Details
![Product Details](./screenshots/product-details.png.png)

### Cart and Checkout
![Cart and Checkout](./screenshots/cart-checkout.png.png)

### My Orders
![My Orders](./screenshots/my-orders.png.png)

### Admin Dashboard
![Admin Dashboard](./screenshots/admin-dashboard.png.png)



---

## ✨ Features

### Customer Features

- User registration and login.
- Google authentication.
- Browse products and categories.
- Search and filter products.
- View detailed product information.
- Select available product variants.
- Add products to cart.
- Manage wishlist.
- Checkout and place Cash on Delivery orders.
- View order history and order details.
- Track order status.
- Submit product reviews for eligible orders.
- Manage profile information and password.

### Admin Features

- Protected admin dashboard.
- View store statistics and analytics.
- Add, edit, and manage products.
- Manage product prices, stock, categories, and variants.
- View and manage customer orders.
- Update order statuses.
- View and manage customer accounts.
- Manage product reviews.

---

## 🛠️ Technology Stack

| Technology      | Purpose                      |
| --------------- | ---------------------------- |
| Next.js 16      | Full-stack React framework   |
| React 19        | User interface               |
| TypeScript      | Type safety                  |
| Tailwind CSS 4  | Styling                      |
| MongoDB         | Database                     |
| Mongoose        | MongoDB object modeling      |
| NextAuth.js v5  | Authentication               |
| Zustand         | Client-side state management |
| React Hook Form | Form handling                |
| Zod             | Data validation              |
| Upstash Redis   | Rate limiting                |
| Vercel          | Deployment                   |

---

## 🚀 Run Locally

### 1. Clone the repository

```bash
git clone https://github.com/ArmanKhorajiya/Elora_e-commerce_website.git
```

### 2. Open the project directory

```bash
cd Elora_e-commerce_website
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env.local` file in the root directory.

Use `.env.example` as a reference and configure the following variables:

```env
MONGODB_URI=your_mongodb_connection_string

AUTH_SECRET=your_generated_auth_secret

AUTH_GOOGLE_ID=your_google_client_id
AUTH_GOOGLE_SECRET=your_google_client_secret

UPSTASH_REDIS_REST_URL=your_upstash_redis_rest_url
UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_rest_token
```

Make sure the required MongoDB, Google OAuth, and Upstash credentials are configured.

### 5. Seed sample products (optional)

```bash
npm run seed
```

This command inserts sample products from `product.json` into the configured MongoDB database. Existing products with matching SKUs or slugs are skipped.

### 6. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📜 Available Scripts

| Command         | Description                         |
| --------------- | ----------------------------------- |
| `npm run dev`   | Start development server            |
| `npm run build` | Create production build             |
| `npm run start` | Start production server             |
| `npm run lint`  | Run ESLint                          |
| `npm run seed`  | Insert sample products into MongoDB |

---

## 🔐 Admin Demo Access

The admin panel is available at:

**Admin URL:** [https://elora-e-commerce-website.vercel.app/admin](https://elora-e-commerce-website.vercel.app/admin)

Admin Credentials:
email: armankhorajiyask\@gmail.com
password: 123

---

## 👨‍💻 Developer

**Arman Khorajiya**

- GitHub: [ArmanKhorajiya](https://github.com/ArmanKhorajiya)
- Project: [ELORA E-Commerce Website](https://github.com/ArmanKhorajiya/Elora_e-commerce_website)

---

## 📄 License

This project was developed as an academic project.
