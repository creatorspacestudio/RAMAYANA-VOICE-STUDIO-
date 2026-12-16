const admin = require("./firebase");

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const match = header.match(/^Bearer (.+)$/i);
    if (!match) return res.status(401).json({ error: "Missing Bearer ID token" });
    req.user = await admin.auth().verifyIdToken(match[1], true);
    next();
  } catch (_) {
    return res.status(401).json({ error: "Invalid or expired Firebase ID token" });
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.admin !== true) {
    return res.status(403).json({ error: "Admin permission required" });
  }
  next();
}

module.exports = { requireAuth, requireAdmin };