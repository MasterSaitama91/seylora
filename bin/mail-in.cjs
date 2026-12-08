// Files one email for hello@seyloragems.com into the Seylora admin inbox.
// cPanel forwarder: hello@seyloragems.com -> "|/home/mysrilankatouris/seylora-app/bin/mail-in.sh" (Pipe to a Program).
// Keeps a raw copy in storage/mail/raw/YYYY-MM/, then POSTs it to the web app on localhost (/api/inbound/pipe).
// Exit 0 = filed (or duplicate). Exit 75 = temporary failure: Exim keeps the message and retries later.
// Nothing may be printed on success (cPanel bounces mail when a pipe prints), so logs go to logs/mail-in.log.
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const LOG = path.join(ROOT, "logs", "mail-in.log");
function log(...a) {
  try {
    fs.mkdirSync(path.dirname(LOG), { recursive: true });
    fs.appendFileSync(LOG, new Date().toISOString() + " " + a.map((x) => (x && x.stack) || String(x)).join(" ") + "\n");
  } catch (e) {
    /* ignore */
  }
}
console.log = log;
console.error = log;
console.warn = log;

function env(name) {
  if (process.env[name]) return process.env[name];
  try {
    const txt = fs.readFileSync(path.join(ROOT, ".env"), "utf8");
    const m = txt.match(new RegExp("^" + name + "\\s*=\\s*(.*)$", "m"));
    if (m) return m[1].trim().replace(/^["']|["']$/g, "");
  } catch (e) {
    /* ignore */
  }
  return "";
}

(async () => {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  const raw = Buffer.concat(chunks);
  if (!raw.length) return;
  const id = "pipe-" + crypto.createHash("sha256").update(raw).digest("hex").slice(0, 40);
  const dir = path.join(ROOT, "storage", "mail", "raw", new Date().toISOString().slice(0, 7));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, id + ".eml"), raw);
  const port = env("PORT") || "3040";
  const res = await fetch("http://127.0.0.1:" + port + "/api/inbound/pipe", {
    method: "POST",
    headers: { "content-type": "message/rfc822", "x-mail-pipe-secret": env("MAIL_PIPE_SECRET") },
    body: raw,
    signal: AbortSignal.timeout(60000),
  });
  const body = await res.text().catch(() => "");
  if (res.status === 403 || res.status === 413) {
    // Not retryable: keep the raw copy, log loudly, do not bounce the sender.
    log("REFUSED", id, res.status, body.slice(0, 200));
    return;
  }
  if (!res.ok) throw new Error("inbox HTTP " + res.status + " " + body.slice(0, 200));
  log("stored", id, body.slice(0, 200));
})()
  .then(() => process.exit(0))
  .catch((e) => {
    log("FAILED", e);
    process.exit(75);
  });
