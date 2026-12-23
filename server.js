import express from "express";

const app = express();
app.use(express.json());
app.use(express.static("public"));

const messages = [];
let clients = [];

app.get("/icon.svg", (_req, res) => {
  res.type("image/svg+xml").send(
    `<svg xmlns="http://w3.org" viewBox="0 0 512 512">
      <rect width="512" height="512" rx="110" fill="#007aff"/>
      <path d="M128 160h256v160H224l-64 48v-48h-32z" fill="#fff"/>
    </svg>`
  );
});

app.get("/messages", (_req, res) => {
  res.json({ messages });
});

app.post("/messages", (req, res) => {
  const { sender, text, replyTo = null } = req.body;
  if (!sender || !text?.trim()) {
    return res.status(400).json({ error: "Missing text" });
  }

  const msg = {
    id: Date.now().toString(),
    sender,
    text: text.trim(),
    replyTo,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  };

  messages.push(msg);
  clients.forEach((c) => c.write(`data: ${JSON.stringify(msg)}\n\n`));
  res.status(201).json(msg);
});

app.get("/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.write(": connected\n\n");

  clients.push(res);
  const keepAlive = setInterval(() => res.write(": ping\n\n"), 25000);

  req.on("close", () => {
    clearInterval(keepAlive);
    clients = clients.filter((c) => c !== res);
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => console.log("Running on", PORT));
