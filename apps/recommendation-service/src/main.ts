import express from "express";
import cookieParser from "cookie-parser";
import { errorMiddleware } from "@ecommerce/error-handler";
import router from "./routes/recommendation.route";

const app = express();

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({
  extended: true,
  limit: "1mb",
}));

app.use(cookieParser());

app.get("/api", (_req, res) => {
  res.json({
    success: true,
    service: "recommendation-service",
  });
});

app.use("/api", router);
app.use(errorMiddleware);

const port = process.env.PORT || 6007;

const server = app.listen(port, () => {
  console.log(
    `Recommendation Service running on port ${port}`,
  );
});

server.on("error", console.error);