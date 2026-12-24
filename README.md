# Sovia — E-Commerce Microservices Platform

![Sovia User Storefront](./docs/user-ui.webp)

**Sovia** is a full-stack, multi-vendor e-commerce platform built with a **Microservices Architecture** inside an **Nx Monorepo**. It features three independent Next.js frontend applications (**User UI**, **Seller UI**, and **Admin UI**), **9 Express backend microservices**, and shared internal packages.


---

## Architecture & Components

### Frontend Applications (`apps/*-ui` — Next.js 16 + React 19)
- **User UI (`@ecommerce/user-ui`):** Browse products, explore offers, manage wishlist and cart, track orders, real-time chat, and notifications.
- **Seller UI (`@ecommerce/seller-ui`):** Seller dashboard for managing products, discount codes, events, orders, payments, and customer chats.
- **Admin UI (`@ecommerce/admin-ui`):** Admin dashboard for managing users, sellers, products, orders, payments, events, system logs, and platform customizations.

### Backend Services (`apps/*-service` — Express 5 / Node.js)
- **API Gateway (`@ecommerce/api-gateway`):** Unified entry point, routing, and rate limiting (`express-http-proxy`, `express-rate-limit`).
- **Auth Service (`@ecommerce/auth-service`):** Authentication, authorization, Swagger docs, and user event tracking.
- **Product Service (`@ecommerce/product-service`):** Product catalog, filtering, and media uploads via ImageKit.
- **Order Service (`@ecommerce/order-service`):** Order management and Stripe payment integration.
- **Admin Service (`@ecommerce/admin-service`):** Administrative operations, analytics, and reporting.
- **Chatting Service (`@ecommerce/chatting-service`):** Real-time messaging using WebSockets (`ws`) and Redis.
- **Recommendation Service (`@ecommerce/recommendation-service`):** Intelligent product recommendations powered by **TensorFlow.js**.
- **Logger Service (`@ecommerce/logger-service`):** Centralized log aggregation and processing via Kafka.
- **Kafka Service (`@ecommerce/kafka-service`):** Event streaming and inter-service messaging (`kafkajs`).

### Shared Packages (`packages/*`)
- `packages/prisma`: Prisma schema and database client (Prisma 6).
- `packages/error-handler`: Standardized error handling middleware and classes.
- `packages/utils`: Shared utilities and Kafka/Redis configurations.
- `packages/middleware`: Shared authentication and validation middlewares.
- `packages/components`: Reusable UI components.

---

## Tech Stack

- **Monorepo & Tooling:** Nx 23, TypeScript 6, ESLint 9, Prettier, Jest 30, Swagger (`swagger-autogen`, `swagger-ui-express`)
- **Frontend:** Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS v4, TanStack Query v5, TanStack Table v9, Zustand, Jotai, React Hook Form + Zod, Recharts, React Simple Maps
- **Backend:** Node.js, Express 5, WebSockets (`ws`), `node-cron`, Nodemailer, EJS, `ua-parser-js`
- **Database, Caching & Messaging:** Prisma ORM 6, Redis (`ioredis` & `@upstash/redis`), Apache Kafka (`kafkajs`)
- **AI & Media:** TensorFlow.js (`@tensorflow/tfjs`), ImageKit (`@imagekit/nodejs`)
- **Payments:** Stripe (`stripe`, `@stripe/stripe-js`, `@stripe/react-stripe-js`)

---

## Prerequisites

- **Node.js** (v22+)
- **npm**
- **Database** compatible with `prisma/schema.prisma`
- **Redis** (or Upstash Redis)
- **Apache Kafka** (for event tracking, messaging, and logging)

---

## Local Setup

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/Esraa-Dev/microservices-app.git]
   cd microservices-app

```

2. **Install dependencies:**
```bash
npm install

```


3. **Configure environment variables:**
Create a `.env` file in the root directory (or per service) using the template below.
4. **Generate Prisma client:**
```bash
npx prisma generate

```


5. **Start all backend services:**
```bash
npm run backend

```


6. **Start all frontend applications:**
```bash
npm run frontend

```



---

## Environment Variables

```env
# Database & Caching
DATABASE_URL=your_database_connection_string
REDIS_URL=your_redis_connection_string
UPSTASH_REDIS_REST_URL=your_upstash_redis_url
UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_token

# Kafka
KAFKA_BROKERS=localhost:9092

# Authentication
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_jwt_refresh_secret

# Payments (Stripe)
STRIPE_SECRET_KEY=your_stripe_secret_key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key

# Media (ImageKit)
IMAGEKIT_PUBLIC_KEY=your_imagekit_public_key
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
IMAGEKIT_URL_ENDPOINT=your_imagekit_url_endpoint

# Email (Nodemailer)
SMTP_HOST=your_smtp_host
SMTP_PORT=587
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password

```

---

## Running Services Individually

| Command | Description |
| --- | --- |
| `npm run gateway` | Start API Gateway |
| `npm run auth` | Start Auth Service |
| `npm run auth-docs` | Generate Swagger docs for Auth Service |
| `npm run product-service` | Start Product Service |
| `npm run order-service` | Start Order Service |
| `npm run admin-service` | Start Admin Service |
| `npm run chatting-service` | Start Chatting Service |
| `npm run recommendation-service` | Start Recommendation Service |
| `npm run logger` | Start Logger Service |
| `npm run kafka` | Start Kafka Service |
| `npm run user-ui` | Start User UI |
| `npm run seller-ui` | Start Seller UI |
| `npm run admin-ui` | Start Admin UI |

---

## CI, Linting, Testing & Build

Run `lint`, `test`, `build`, and `typecheck` across all projects:

```bash
npx nx run-many -t lint test build typecheck

```

Run a specific target without Nx cache:

```bash
npx nx run @ecommerce/auth-service:typecheck --skip-nx-cache

```


## Author

**Esraa Mohammad** — Full Stack Web Developer

* **GitHub:** [@Esraa-Dev](https://github.com/Esraa-Dev)
* **Portfolio:** [esraa-dev-portfolio-zeta.vercel.app](https://esraa-dev-portfolio-zeta.vercel.app)

---

## License

This project is licensed under the **MIT** License.