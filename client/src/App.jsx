import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:5001";
const ROOMS = ["general", "developers", "data-science", "random"];

export default function App() {
  const [username, setUsername] = useState("");
  const [room, setRoom] = useState("general");
  const [joined, setJoined] = useState(false);
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [draft, setDraft] = useState("");
  const socketRef = useRef(null);
  const typingTimeout = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUsers]);

  function join(e) {
    e.preventDefault();
    if (!username.trim()) return;

    const socket = io(SERVER_URL);
    socketRef.current = socket;

    socket.on("connect", () => socket.emit("joinRoom", { username: username.trim(), room }));
    socket.on("roomHistory", (history) => setMessages(history));
    socket.on("message", (msg) => setMessages((prev) => [...prev, msg]));
    socket.on("systemMessage", (msg) =>
      setMessages((prev) => [...prev, { ...msg, system: true }])
    );
    socket.on("roomUsers", ({ users }) => setUsers(users));
    socket.on("typing", (name) =>
      setTypingUsers((prev) => (prev.includes(name) ? prev : [...prev, name]))
    );
    socket.on("stopTyping", (name) =>
      setTypingUsers((prev) => prev.filter((u) => u !== name))
    );

    setJoined(true);
  }

  function send(e) {
    e.preventDefault();
    if (!draft.trim()) return;
    socketRef.current.emit("sendMessage", draft.trim());
    socketRef.current.emit("stopTyping");
    setDraft("");
  }

  function handleTyping(value) {
    setDraft(value);
    socketRef.current?.emit("typing");
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(
      () => socketRef.current?.emit("stopTyping"),
      1200
    );
  }

  if (!joined) {
    return (
      <main className="join-page">
        <form className="join-card" onSubmit={join}>
          <h1>Real-time Chat</h1>
          <p>Pick a name and a room to start chatting.</p>
          <input
            placeholder="Your name"
            value={username}
            maxLength={30}
            required
            onChange={(e) => setUsername(e.target.value)}
          />
          <select value={room} onChange={(e) => setRoom(e.target.value)}>
            {ROOMS.map((r) => (
              <option key={r} value={r}>#{r}</option>
            ))}
          </select>
          <button type="submit">Join room</button>
        </form>
      </main>
    );
  }

  return (
    <main className="chat-page">
      <aside className="sidebar">
        <h2>#{room}</h2>
        <p className="muted">{users.length} online</p>
        <ul>
          {users.map((u) => (
            <li key={u}><span className="online-dot" />{u}{u === username.trim() ? " (you)" : ""}</li>
          ))}
        </ul>
      </aside>

      <section className="chat">
        <div className="messages">
          {messages.map((msg) =>
            msg.system ? (
              <p key={msg.id} className="system">{msg.text}</p>
            ) : (
              <div
                key={msg.id}
                className={`bubble ${msg.username === username.trim() ? "mine" : ""}`}
              >
                <small>{msg.username} · {new Date(msg.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small>
                <p>{msg.text}</p>
              </div>
            )
          )}
          <div ref={bottomRef} />
        </div>

        <p className="typing">
          {typingUsers.length > 0 && `${typingUsers.join(", ")} ${typingUsers.length === 1 ? "is" : "are"} typing…`}
        </p>

        <form className="composer" onSubmit={send}>
          <input
            placeholder={`Message #${room}`}
            value={draft}
            maxLength={1000}
            onChange={(e) => handleTyping(e.target.value)}
          />
          <button type="submit">Send</button>
        </form>
      </section>
    </main>
  );
}
