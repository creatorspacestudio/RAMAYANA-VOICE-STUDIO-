const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const admin = require("./firebase");
const { requireAuth, requireAdmin } = require("./middleware");

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",") : true }));
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => res.json({
  service: "RAMAYANA Voice Backend",
  status: "running"
}));

app.get("/health", (_req, res) => res.json({ ok: true }));

// One-time bootstrap: only the Firebase UID configured in Render can claim admin.
app.post("/v1/admin/bootstrap", requireAuth, async (req, res) => {
  try {
    const bootstrapUid = process.env.ADMIN_BOOTSTRAP_UID;
    if (!bootstrapUid) return res.status(503).json({ error: "Admin bootstrap is not configured" });
    if (req.user.uid !== bootstrapUid) return res.status(403).json({ error: "Not the configured bootstrap user" });

    const user = await admin.auth().getUser(req.user.uid);
    await admin.auth().setCustomUserClaims(req.user.uid, {
      ...(user.customClaims || {}),
      admin: true
    });
    await admin.firestore().collection("users").doc(req.user.uid).set({
      uid: req.user.uid,
      email: user.email || null,
      role: "admin",
      active: true,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    return res.json({
      ok: true,
      message: "Admin role assigned. Sign out and sign in again to refresh the ID token."
    });
  } catch (error) {
    console.error("Admin bootstrap failed:", error.message);
    return res.status(500).json({ error: "Admin bootstrap failed" });
  }
});

// Admin-only actor account creation. Password is never stored in Firestore.
app.post("/v1/admin/actors", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { email, password, displayName } = req.body || {};
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "A valid email is required" });
    }
    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }
    const user = await admin.auth().createUser({
      email: email.trim().toLowerCase(),
      password,
      displayName: typeof displayName === "string" ? displayName.trim().slice(0, 80) : ""
    });
    await admin.auth().setCustomUserClaims(user.uid, { admin: false });
    await admin.firestore().collection("users").doc(user.uid).set({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || "",
      role: "actor",
      active: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    return res.status(201).json({
      ok: true,
      actor: { uid: user.uid, email: user.email, displayName: user.displayName || "", role: "actor" }
    });
  } catch (error) {
    if (error.code === "auth/email-already-exists") {
      return res.status(409).json({ error: "An account with this email already exists" });
    }
    console.error("Actor creation failed:", error.message);
    return res.status(500).json({ error: "Actor creation failed" });
  }
});

app.get("/v1/me", requireAuth, async (req, res) => {
  const snap = await admin.firestore().collection("users").doc(req.user.uid).get();
  return res.json({
    uid: req.user.uid,
    email: req.user.email || null,
    admin: req.user.admin === true,
    profile: snap.exists ? snap.data() : null
  });
});

const port = Number(process.env.PORT || 10000);
app.listen(port, "0.0.0.0", () => console.log(`Backend listening on ${port}`));