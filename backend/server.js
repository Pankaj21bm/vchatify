import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import colors from "colors";
import userRoutes from "./routes/userRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import turnServerRoute from "./routes/turnServerRoutes.js"
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import { Server } from "socket.io";
import path from "path";
import cors from 'cors';
import http from 'http';
import { handleSocketQueries, handleChatSocketQueries, handleCallSocketQueries, handleVoiceCallSocketQueries } from "./sockets/handleSockets.js";
dotenv.config();

const app = express();

try {
  await connectDB();
  console.log("database connected");
} catch (error) {
  console.log(error)
}


app.use(cors());
app.use(express.json());
app.use("/api/user", userRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/message", messageRoutes);
app.use("/api/turn", turnServerRoute);

const __dirname = path.resolve();
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../frontend/dist")));
  app.get("*", (req, res) => {
    res.sendFile(path.resolve(__dirname, "../frontend/dist/index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.send("Our API is running fine");
  });
}

app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 5000;
const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: "*",
    credentials: true,
  },
});

io.on("connection", (socket) => {
  handleSocketQueries(io, socket);
  handleChatSocketQueries(io, socket);
  handleCallSocketQueries(io, socket);
  handleVoiceCallSocketQueries(io, socket);
});

const server = httpServer.listen(
  port, () => {
    console.log(`The server started at http://localhost:${port}`.blue.bold.italic)
  }
);