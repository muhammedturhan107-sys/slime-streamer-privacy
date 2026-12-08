const express = require("express");
const helmet = require("helmet");
const session = require("express-session");
const { rateLimit } = require("express-rate-limit");
const crypto = require("node:crypto");
const path = require("node:path");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "mami";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const SESSION_SECRET = process.env.SESSION_SECRET || "";
const TRIGGER_TOKEN = process.env.TRIGGER_TOKEN || "";
const TRIGGER_PHRASE = process.env.TRIGGER_PHRASE || "sftp bilgilerii";
const MC_PLAYER = (process.env.MC_PLAYER || "mami").toLowerCase();

if (!ADMIN_PASSWORD || !SESSION_SECRET) {
  console.error("Missing required environment variables: ADMIN_PASSWORD and SESSION_SECRET.");
  process.exit(1);
}

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"],
      formAction: ["'self'"]
    }
  }
}));
app.use(express.json({ limit: "4kb" }));
app.use(session({
  name: "slime_sftp_session",
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 30 * 60 * 1000
  }
}));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Çok fazla giriş denemesi. Biraz sonra tekrar dene." }
});

let lastTrigger = null;

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function requireAdmin(req, res, next) {
  if (!req.session || req.session.admin !== true) {
    return res.status(401).json({ error: "Oturum gerekli." });
  }
  next();
}

function sftpPayload() {
  const fields = {
    host: process.env.SFTP_HOST || "",
    port: process.env.SFTP_PORT || "22",
    username: process.env.SFTP_USERNAME || "",
    password: process.env.SFTP_PASSWORD || "",
    remotePath: process.env.SFTP_REMOTE_PATH || "/"
  };
  return {
    configured: Boolean(fields.host && fields.username && fields.password),
    ...fields
  };
}

app.get("/healthz", (_req, res) => res.json({ ok: true, service: "slime-mc-sftp-panel" }));

app.post("/api/login", loginLimiter, (req, res) => {
  const username = String(req.body?.username || "");
  const password = String(req.body?.password || "");
  if (!safeEqual(username, ADMIN_USERNAME) || !safeEqual(password, ADMIN_PASSWORD)) {
    return res.status(401).json({ error: "Kullanıcı adı veya parola hatalı." });
  }
  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ error: "Oturum oluşturulamadı." });
    req.session.admin = true;
    req.session.username = ADMIN_USERNAME;
    res.json({ ok: true, username: ADMIN_USERNAME });
  });
});

app.post("/api/logout", requireAdmin, (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("slime_sftp_session", { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production" });
    res.json({ ok: true });
  });
});

app.get("/api/me", (req, res) => {
  res.json({ authenticated: req.session?.admin === true, username: req.session?.admin ? ADMIN_USERNAME : null });
});

app.get("/api/state", requireAdmin, (_req, res) => {
  const triggered = Boolean(lastTrigger);
  res.json({
    server: process.env.MC_SERVER_ADDRESS || "slimemc.mangoohost.live",
    player: MC_PLAYER,
    phrase: TRIGGER_PHRASE,
    triggered,
    triggeredAt: lastTrigger?.at || null,
    triggeredBy: lastTrigger?.player || null,
    sftp: triggered ? sftpPayload() : null,
    bridge: TRIGGER_TOKEN ? "webhook-ready" : "token-missing"
  });
});

/*
 * This endpoint is ready for a trusted chat bridge.
 * A Paper plugin, console integration, or other authorized bridge must send
 * the signed event. A normal Minecraft server status query cannot read chat.
 */
app.post("/api/trigger", (req, res) => {
  if (!TRIGGER_TOKEN) return res.status(503).json({ error: "TRIGGER_TOKEN yapılandırılmamış." });
  const authorization = String(req.get("authorization") || "");
  const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!safeEqual(supplied, TRIGGER_TOKEN)) return res.status(401).json({ error: "Yetkisiz webhook." });

  const player = String(req.body?.player || "").trim().toLowerCase();
  const message = String(req.body?.message || "").trim();
  if (player !== MC_PLAYER || message !== TRIGGER_PHRASE) {
    return res.status(403).json({ error: "Oyuncu veya tetikleyici cümle eşleşmedi." });
  }

  lastTrigger = { at: new Date().toISOString(), player };
  res.json({ ok: true, triggered: true });
});

app.use(express.static(path.join(__dirname, "public"), {
  index: "index.html",
  dotfiles: "deny",
  etag: true,
  maxAge: process.env.NODE_ENV === "production" ? "1h" : 0
}));

app.use((_req, res) => res.status(404).json({ error: "Bulunamadı." }));

app.listen(PORT, "0.0.0.0", () => {
  console.log("SLIME MC SFTP Panel listening on port " + PORT);
});