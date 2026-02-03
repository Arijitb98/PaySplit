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

  app.listen(config.port, () =>
    console.log("Server listening on", config.port)
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
