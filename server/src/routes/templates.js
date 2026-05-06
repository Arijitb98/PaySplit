// server/src/routes/templates.js
const express = require("express");
const router = express.Router();
const Template = require("../models/Template");
const isProd = process.env.NODE_ENV === "production";

// Create a new template
router.post("/", async (req, res) => {
  try {
    const { name, upiId, defaultAmount, category, note } = req.body;
    const template = new Template({ 
      name, 
      vpa: upiId, // Map upiId from frontend to vpa in database
      defaultAmount, 
      category, 
      note 
    });
    await template.save();
    // Return with upiId for frontend compatibility
    res.status(201).json({ 
      ...template.toObject(), 
      upiId: template.vpa 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: isProd ? "server error" : err.message });
  }
});

// Get all templates
router.get("/", async (req, res) => {
  try {
    const templates = await Template.find().lean();
    // Map vpa to upiId for frontend compatibility
    const mapped = templates.map(t => ({ ...t, upiId: t.vpa }));
    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: isProd ? "server error" : err.message });
  }
});

// Get a single template by ID
router.get("/:id", async (req, res) => {
  try {
    const template = await Template.findById(req.params.id).lean();
    if (!template) return res.status(404).json({ error: "Template not found" });
    res.json({ ...template, upiId: template.vpa });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: isProd ? "server error" : err.message });
  }
});

// Update a template by ID
router.put("/:id", async (req, res) => {
  try {
    const { name, upiId, defaultAmount, category, note } = req.body;
    const template = await Template.findByIdAndUpdate(
      req.params.id,
      { name, vpa: upiId, defaultAmount, category, note },
      { new: true }
    ).lean();
    if (!template) return res.status(404).json({ error: "Template not found" });
    res.json({ ...template, upiId: template.vpa });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: isProd ? "server error" : err.message });
  }
});

// Delete a template by ID
router.delete("/:id", async (req, res) => {
  try {
    const template = await Template.findByIdAndDelete(req.params.id);
    if (!template) return res.status(404).json({ error: "Template not found" });
    res.json({ message: "Template deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: isProd ? "server error" : err.message });
  }
});

module.exports = router;
