// Rise N Shine Donut — Enfield CT — server.js (lane template: node http, no deps)
// Serves public/ with query-string stripping, /healthz, and POST /contact relay to Brevo.
// Funnel lines: bare console.log "OPEN "/"CLICK "/"CONTACT "/"MAILSENT" (funnel_aggregate parser).
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, "public");
const SITE = "risenshine-donut";
const MAILTO = process.env.MAILTO || "jarvis+websites@onsmalltalk.com";
const BREVO_KEY = process.env.BREVO_API_KEY || "";
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2"
};

function send(res, code, type, body, extra) {
  const h = Object.assign({ "Content-Type": type, "Content-Length": Buffer.byteLength(body) }, extra || {});
  res.writeHead(code, h);
  res.end(body);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) { reject(new Error("body too large")); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://" + (req.headers.host || "localhost"));
  const pathname = u.pathname;
  const ua = (req.headers["user-agent"] || "").slice(0, 60);
  const ts = new Date().toISOString();
  // demo hosts stay out of search indexes until payment (noindex header + meta)
  res.setHeader("x-robots-tag", "noindex, nofollow");

  try {
    if (req.method === "GET" || req.method === "HEAD") {
      if (pathname === "/healthz") {
        return send(res, 200, "text/plain; charset=utf-8", "ok\n");
      }
      if (pathname === "/open") {
        const t = u.searchParams.get("t") || "none";
        console.log("OPEN " + SITE + " " + JSON.stringify({ t: t, ua: ua, ts: ts }));
        const gif = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");
        return send(res, 200, "image/gif", req.method === "HEAD" ? "" : gif);
      }
      // open/visit funnel: any utm-tagged GET counts as a click on that link
      if (u.searchParams.has("utm_content") || u.searchParams.has("utm_source") || u.searchParams.has("utm_medium")) {
        const c = u.searchParams.get("utm_content") || "";
        console.log("CLICK " + SITE + " " + JSON.stringify({ c: c, path: pathname, ua: ua, ts: ts }));
      }
      // serve file (strip query, prevent traversal)
      let rel = decodeURIComponent(pathname);
      if (rel.endsWith("/")) rel += "index.html";
      const fp = path.normalize(path.join(PUB, rel));
      if (!fp.startsWith(PUB)) return send(res, 403, "text/plain", "forbidden\n");
      let file = fp;
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        if (fs.existsSync(file + ".html")) file = file + ".html";
        else if (fs.existsSync(path.join(file, "index.html"))) file = path.join(file, "index.html");
        else file = path.join(PUB, "404.html");
      }
      const ext = path.extname(file).toLowerCase();
      const code = file.endsWith("404.html") ? 404 : 200;
      return send(res, code, MIME[ext] || "application/octet-stream", fs.readFileSync(file), { "Cache-Control": "no-cache" });
    }

    if (req.method === "POST" && pathname === "/contact") {
      const body = await readBody(req, 64 * 1024);
      const p = new URLSearchParams(body);
      const get = (k) => (p.get(k) || "").trim().slice(0, 500);
      const kind = get("kind") === "reservation" ? "reservation" : "note";
      const name = get("name") || "anonymous";
      const email = get("email");
      const phone = get("phone");
      const msg = get("message");
      if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        return send(res, 400, "text/plain; charset=utf-8", "Please provide a valid email address.\n");
      }
      if (kind === "reservation") {
        const date = get("date"), time = get("time"), party = get("party");
        var lines = ["Reservation request from " + name, ""];
        if (date) lines.push("Date: " + date);
        if (time) lines.push("Time: " + time);
        if (party) lines.push("Party size: " + party);
        if (phone) lines.push("Phone: " + phone);
        var extra = msg ? ["", "Note:", msg] : [];
        lines = lines.concat(extra);
      } else {
        if (!msg) return send(res, 400, "text/plain; charset=utf-8", "Please include a message.\n");
        var lines = ["Message from " + name + " (" + email + ")", ""];
        if (phone) lines.push("Phone: " + phone);
        lines.push("", msg);
      }
      console.log("CONTACT " + SITE + " " + JSON.stringify({ k: kind, name: name, email: email, phone: phone, len: msg.length, ts: ts }));
      if (!BREVO_KEY) {
        console.log("MAILERR brevo key missing");
        return send(res, 502, "text/plain; charset=utf-8", "Contact relay not configured yet.\n");
      }
      try {
        const r = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "api-key": BREVO_KEY, "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({
            sender: { email: "jarvis+websites@onsmalltalk.com", name: "Rise N Shine Donut website" },
            to: [{ email: MAILTO }],
            subject: kind === "reservation" ? "[SITE] reservation request from " + name : "[SITE] message from " + name,
            textContent: lines.join("\n"),
            replyTo: { email }
          })
        });
        const txt = await r.text();
        if (!r.ok) {
          console.log("MAILERR brevo " + r.status + " " + txt.slice(0, 200));
          return send(res, 502, "text/plain; charset=utf-8", "Sorry — the form could not be delivered right now. Please call the shop.\n");
        }
        console.log("MAILSENT " + SITE + " " + JSON.stringify({ kind: kind, to: MAILTO, name: name, ts: ts }));
        res.writeHead(303, { Location: "/thanks" });
        return res.end();
      } catch (e) {
        console.log("MAILERR " + String(e && e.message || e));
        return send(res, 502, "text/plain; charset=utf-8", "Sorry — the form could not be delivered right now. Please call the shop.\n");
      }
    }

    return send(res, 405, "text/plain; charset=utf-8", "method not allowed\n");
  } catch (e) {
    console.log("ERR " + String(e && e.message || e));
    return send(res, 500, "text/plain; charset=utf-8", "server error\n");
  }
});

server.listen(PORT, () => console.log(SITE + " listening on " + PORT));