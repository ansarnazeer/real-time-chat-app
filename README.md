# Real-time Chat App

A real-time chat application built with **React, Node.js, Express and Socket.io**. Users pick a display name, join a room, see who is online, get typing indicators, and exchange messages instantly over WebSockets.

## Features

- Join with a display name and choose (or create) a chat room
- Real-time messaging with Socket.io — no page refresh, no polling
- Online users list per room, updated as people join and leave
- "X is typing…" indicator with automatic timeout
- Join/leave system messages
- Recent message history per room (last 50 messages, kept in server memory)
- Clean, responsive chat UI

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React (Vite), socket.io-client |
| Backend | Node.js, Express, Socket.io |
| Transport | WebSockets (with long-polling fallback) |

## Architecture

```
React client ──Socket.io events──▶ Express + Socket.io server
   joinRoom        ──────────────▶  adds socket to room, sends history + user list
   sendMessage     ──────────────▶  stores message, broadcasts to room
   typing          ──────────────▶  broadcasts typing state to room
   disconnect      ──────────────▶  removes user, updates online list
```

State (rooms, users, history) is kept in memory on the server, which keeps the project simple to run. For a production version, history would move to MongoDB and multiple server instances would use the Socket.io Redis adapter.

## Getting started

### 1. Start the server

```bash
cd server
npm install
npm run dev        # http://localhost:5001
```

### 2. Start the client

```bash
cd client
npm install
npm run dev        # http://localhost:5173
```

Open the client in two browser windows (or share it on your network) to chat with yourself and see the typing indicator and online list update live.

## Socket events

| Event | Direction | Payload |
|---|---|---|
| `joinRoom` | client → server | `{ username, room }` |
| `roomHistory` | server → client | array of recent messages |
| `roomUsers` | server → room | `{ room, users }` |
| `sendMessage` | client → server | message text |
| `message` | server → room | `{ id, username, text, time }` |
| `systemMessage` | server → room | join/leave notice |
| `typing` / `stopTyping` | both ways | username |

## What I learned

- How WebSockets differ from HTTP request/response and when to use each
- Socket.io rooms for scoping broadcasts
- Managing presence (online users) across connect/disconnect
- Debouncing typing events so the network is not flooded

## Author

Mohammed Ansar — [GitHub](https://github.com/ansarnazeer) · [Portfolio](https://ansar-portfolio-rose.vercel.app/)

## License

MIT
