
import express from "express";
import cookieParser from "cookie-parser";
import { createWebSocketServer } from "./websocket";
import { startConsumer } from "./chat-message.consumer";
import chatRouter from "./routes/chat.routes";

const app = express();

app.use(express.json({ limit: "10mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "10mb",
  })
);

app.use(cookieParser());

app.get("/", (req, res) => {
  res.send({
    message: "Welcome to chatting-service!",
  });
});

app.use("/api", chatRouter);

const port = process.env.PORT || 6006;

const server = app.listen(port, () => {
  console.log(
    `Listening at http://localhost:${port}/`
  );
});

server.on("error", console.error);

createWebSocketServer(server).catch((error) => {
  console.error("WebSocket server error:", error);
});

startConsumer().catch((error) => {
  console.error("Kafka consumer error:", error);
});
