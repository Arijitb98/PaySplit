const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const config = require("./config");

const authRoutes = require("./routes/auth");
const templatesRoutes = require("./routes/templates");
const qrRoutes = require("./routes/qr");
const splitsRoutes = require("./routes/splits");

async function main() {
  await mongoose.connect(config.mongoUri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
  console.log("Mongo connected");

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "5mb" }));

  app.use("/api/auth", authRoutes);
  app.use("/api/templates", templatesRoutes);
  app.use("/api/qr", qrRoutes);
  app.use("/api/splits", splitsRoutes);

  app.get("/", (req, res) => res.json({ ok: true }));

  app.use((req, res) => res.status(404).json({ error: "Not found" }));

  // Central error handler: never disclose stack traces in production.
  app.use((err, req, res, next) => {
    const isProd = req.app.get("env") === "production";

    // Malformed JSON (e.g., body-parser / express.json parse errors)
    if (err && (err.type === "entity.parse.failed" || (err instanceof SyntaxError && "body" in err))) {
      return res.status(400).json({ error: "Invalid JSON" });
    }

    const status = Number(err?.status || err?.statusCode || 500);
    const safeMessage = status >= 500 ? "server error" : (err?.message || "error");

    if (!isProd) {
      console.error(err);
      return res.status(status).json({ error: safeMessage, stack: err?.stack });
    }

    // In production log server-side only.
    console.error(err);
    return res.status(status).json({ error: safeMessage });
  });

  app.listen(config.port, () =>
    console.log("Server listening on", config.port)
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
