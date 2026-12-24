import express from "express";
import cors from "cors";
import proxy from "express-http-proxy";
import morgan from "morgan";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import cookieParser from "cookie-parser";
import initializeSiteConfig from "./libs/initializeSiteConfig";

const app = express();

app.use(
  cors({
    origin: [
      process.env.USER_UI_URL || "http://localhost:3000",
      process.env.SELLER_UI_URL || "http://localhost:3001",
      process.env.ADMIN_UI_URL || "http://localhost:3002",
    ],
    credentials: true,
  }),
);

app.use(morgan("dev"));
app.use(cookieParser());

app.set("trust proxy", 1);

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ""),
    message: {
      success: false,
      message: "Too many requests. Please try again later.",
    },
  }),
);

app.get("/gateway-health", (_req, res) => {
  res.json({
    success: true,
    service: "api-gateway",
  });
});

app.use(
  "/api/chatting",
  proxy(process.env.CHATTING_SERVICE_URL || "http://localhost:6006", {
    proxyReqPathResolver: (req) => `/api${req.url}`,
    limit: "100mb",
  }),
);

app.use(
  "/api/admin",
  proxy(process.env.ADMIN_SERVICE_URL || "http://localhost:6004", {
    proxyReqPathResolver: (req) => `/api${req.url}`,
    limit: "100mb",
  }),
);

app.use(
  "/api/order",
  proxy(process.env.ORDER_SERVICE_URL || "http://localhost:6003", {
    proxyReqPathResolver: (req) => `/api${req.url}`,
    limit: "100mb",
  }),
);

app.use(
  "/api/products",
  proxy(process.env.PRODUCT_SERVICE_URL || "http://localhost:6002", {
    proxyReqPathResolver: (req) => `/api/products${req.url}`,
    limit: "100mb",
  }),
);

app.use(
  "/api/recommendation",
  proxy(
    process.env.RECOMMENDATION_SERVICE_URL || "http://localhost:6007",
    {
      proxyReqPathResolver: (req) => `/api${req.url}`,
    },
  ),
);

app.use(
  "/api",
  proxy(process.env.AUTH_SERVICE_URL || "http://localhost:6001", {
    proxyReqPathResolver: (req) => `/api${req.url}`,
    limit: "100mb",
  }),
);

const port = process.env.PORT || 8080;

const server = app.listen(port, async () => {
  console.log(`API Gateway listening on port ${port}`);

  try {
    await initializeSiteConfig();
    console.log("Site configuration initialized.");
  } catch (error) {
    console.error("Site configuration failed:", error);
  }
});

server.on("error", console.error);