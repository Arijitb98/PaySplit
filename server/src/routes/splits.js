// server/src/routes/splits.js
const express = require("express");
const router = express.Router();
const SplitGroup = require("../models/SplitGroup");
const SplitItem = require("../models/SplitItem");
const isProd = process.env.NODE_ENV === "production";

// Create a new split group with participants
router.post("/", async (req, res) => {
  try {
    // Supports two payload shapes:
    // 1) Percentage-based groups (client UI): { name, members: [{ name, percentage }] }
    // 2) Amount-based groups: { title, totalAmount, currency, participants: [{ name, email, amount, vpa }] }
    const { name, members, title, totalAmount, currency, participants, payeeUpiId, payeeName } = req.body;

    if (Array.isArray(members)) {
      const splitGroup = new SplitGroup({
        name,
        members,
        title: title ?? name,
        totalAmount,
        currency,
        payeeUpiId,
        payeeName,
      });
      await splitGroup.save();
      return res.status(201).json(splitGroup);
    }

    const splitGroup = new SplitGroup({ title, totalAmount, currency });
    await splitGroup.save();

    const safeParticipants = Array.isArray(participants) ? participants : [];
    const splitItems = safeParticipants.map((p) => ({
      splitGroupId: splitGroup._id,
      name: p.name,
      email: p.email,
      amount: p.amount,
      vpa: p.vpa,
    }));

    if (splitItems.length) {
      await SplitItem.insertMany(splitItems);
    }

    // Provide `members` for the client UI as well.
    const computedMembers = splitItems.map((p) => ({
      name: p.name,
      percentage:
        typeof totalAmount === "number" && totalAmount > 0 && typeof p.amount === "number"
          ? Math.round((p.amount / totalAmount) * 100)
          : 0,
    }));

    return res.status(201).json({ ...splitGroup.toObject(), participants: splitItems, members: computedMembers });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: isProd ? "server error" : err.message });
  }
});

// Get all split groups with participants
router.get("/", async (req, res) => {
  try {
    const groups = await SplitGroup.find().lean();
    const result = await Promise.all(
      groups.map(async (group) => {
        // If this is a percentage-based group, return as-is.
        if (Array.isArray(group.members) && group.members.length) {
          return group;
        }

        const items = await SplitItem.find({ splitGroupId: group._id }).lean();
        const computedMembers = items.map((p) => ({
          name: p.name,
          percentage:
            typeof group.totalAmount === "number" && group.totalAmount > 0 && typeof p.amount === "number"
              ? Math.round((p.amount / group.totalAmount) * 100)
              : 0,
        }));

        return { ...group, participants: items, members: computedMembers };
      })
    );
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: isProd ? "server error" : err.message });
  }
});

// Get a single split group by ID with participants
router.get("/:id", async (req, res) => {
  try {
    const group = await SplitGroup.findById(req.params.id).lean();
    if (!group) return res.status(404).json({ error: "Split group not found" });
    if (Array.isArray(group.members) && group.members.length) {
      return res.json(group);
    }

    const participants = await SplitItem.find({ splitGroupId: group._id }).lean();
    const computedMembers = participants.map((p) => ({
      name: p.name,
      percentage:
        typeof group.totalAmount === "number" && group.totalAmount > 0 && typeof p.amount === "number"
          ? Math.round((p.amount / group.totalAmount) * 100)
          : 0,
    }));

    return res.json({ ...group, participants, members: computedMembers });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: isProd ? "server error" : err.message });
  }
});

// Update split group and participants
router.put("/:id", async (req, res) => {
  try {
    const { name, members, title, totalAmount, currency, participants, payeeUpiId, payeeName } = req.body;

    if (Array.isArray(members)) {
      const updated = await SplitGroup.findByIdAndUpdate(
        req.params.id,
        { name, members, title: title ?? name, totalAmount, currency, payeeUpiId, payeeName },
        { new: true }
      ).lean();
      if (!updated) return res.status(404).json({ error: "Split group not found" });
      return res.json(updated);
    }

    const splitGroup = await SplitGroup.findByIdAndUpdate(
      req.params.id,
      { title, totalAmount, currency, payeeUpiId, payeeName },
      { new: true }
    );
    if (!splitGroup) return res.status(404).json({ error: "Split group not found" });

    const safeParticipants = Array.isArray(participants) ? participants : [];
    const updatedParticipants = await Promise.all(
      safeParticipants.map(async (p) => {
        if (p._id) {
          return await SplitItem.findByIdAndUpdate(
            p._id,
            {
              name: p.name,
              email: p.email,
              amount: p.amount,
              vpa: p.vpa,
              status: p.status,
            },
            { new: true }
          );
        }
        const newItem = new SplitItem({
          splitGroupId: splitGroup._id,
          name: p.name,
          email: p.email,
          amount: p.amount,
          vpa: p.vpa,
        });
        return await newItem.save();
      })
    );

    const computedMembers = updatedParticipants
      .filter(Boolean)
      .map((p) => ({
        name: p.name,
        percentage:
          typeof totalAmount === "number" && totalAmount > 0 && typeof p.amount === "number"
            ? Math.round((p.amount / totalAmount) * 100)
            : 0,
      }));

    return res.json({ ...splitGroup.toObject(), participants: updatedParticipants, members: computedMembers });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: isProd ? "server error" : err.message });
  }
});

// Delete split group and all participants
router.delete("/:id", async (req, res) => {
  try {
    const splitGroup = await SplitGroup.findByIdAndDelete(req.params.id);
    if (!splitGroup)
      return res.status(404).json({ error: "Split group not found" });
    await SplitItem.deleteMany({ splitGroupId: req.params.id });
    res.json({ message: "Split group and participants deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: isProd ? "server error" : err.message });
  }
});

module.exports = router;
