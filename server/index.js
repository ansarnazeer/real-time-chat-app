import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import { Server } from "socket.io";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*" },
});

const PORT = process.env.PORT || 5001;
const HISTORY_LIMIT = 50;

app.use(cors());
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

// In-memory state: socketId -> { username, room }, room -> [messages]
const users = new Map();
const history = new Map();

function roomUsers(room) {
  return [...users.values()]
    .filter((u) => u.room === room)
    .map((u) => u.username);
}

io.on("connection", (socket) => {
  socket.on("joinRoom", ({ username, room } = {}) => {
    const name = String(username || "").trim().slice(0, 30);
    const roomName = String(room || "").trim().slice(0, 30) || "general";
    if (!name) return;

    users.set(socket.id, { username: name, room: roomName });
    socket.join(roomName);

    socket.emit("roomHistory", history.get(roomName) ?? []);
    io.to(roomName).emit("roomUsers", { room: roomName, users: roomUsers(roomName) });
    socket.to(roomName).emit("systemMessage", {
      id: `${Date.now()}-join-${socket.id}`,
      text: `${name} joined the room`,
      time: new Date().toISOString(),
    });
  });

  socket.on("sendMessage", (text) => {
    const user = users.get(socket.id);
    const clean = String(text || "").trim().slice(0, 1000);
    if (!user || !clean) return;

    const message = {
      id: `${Date.now()}-${socket.id}`,
      username: user.username,
      text: clean,
      time: new Date().toISOString(),
    };

    const roomHistory = history.get(user.room) ?? [];
    roomHistory.push(message);
    history.set(user.room, roomHistory.slice(-HISTORY_LIMIT));

    io.to(user.room).emit("message", message);
  });

  socket.on("typing", () => {
    const user = users.get(socket.id);
    if (user) socket.to(user.room).emit("typing", user.username);
  });

  socket.on("stopTyping", () => {
    const user = users.get(socket.id);
    if (user) socket.to(user.room).emit("stopTyping", user.username);
  });

  socket.on("disconnect", () => {
    const user = users.get(socket.id);
    if (!user) return;
    users.delete(socket.id);
    io.to(user.room).emit("roomUsers", { room: user.room, users: roomUsers(user.room) });
    io.to(user.room).emit("systemMessage", {
      id: `${Date.now()}-leave-${socket.id}`,
      text: `${user.username} left the room`,
      time: new Date().toISOString(),
    });
  });
});

httpServer.listen(PORT, () => {
  console.log(`Chat server running on http://localhost:${PORT}`);
});
