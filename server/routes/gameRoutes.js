const express = require('express');
const mongoose = require('mongoose');
const WorldState = require('../models/WorldState');
const TileState = require('../models/TileState');
const gameRules = require('../config/gameRules');
const { TILES } = require('../config/boardConfig');

// Fallback memory กรณีเปิดเว็บก่อนใส่ MONGO_URI
let fallbackWorld = { isFlipped: false, globalLapCount: 0, jackpotPot: 5000 };

module.exports = function createGameRoutes(io) {
  const router = express.Router();

  router.get('/bootstrap', async (req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    try {
      if (dbConnected) {
        const [world, tiles] = await Promise.all([
          WorldState.findOne({ key: 'main_world' }).lean(),
          TileState.find({}).sort({ tileIndex: 1 }).lean()
        ]);
        return res.json({
          dbConnected: true,
          rules: gameRules,
          board: TILES,
          world: world || fallbackWorld,
          tiles
        });
      }
      const emptyTiles = TILES.map((t) => ({
        tileIndex: t.index, ownerName: null, tier: 0, occupantName: null
      }));
      return res.json({
        dbConnected: false,
        rules: gameRules,
        board: TILES,
        world: fallbackWorld,
        tiles: emptyTiles
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ปุ่มทดสอบ World Flip แบบเรียลไทม์ (บันทึกลง DB จริง + ซิงค์ทุกคนผ่าน Socket.io)
  router.post('/demo-flip', async (req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    try {
      let updatedWorld;
      if (dbConnected) {
        const current = await WorldState.findOne({ key: 'main_world' });
        const nextFlip = current ? !current.isFlipped : true;
        updatedWorld = await WorldState.findOneAndUpdate(
          { key: 'main_world' },
          { $set: { isFlipped: nextFlip }, $inc: { globalLapCount: 1 } },
          { upsert: true, new: true }
        ).lean();
      } else {
        fallbackWorld = {
          ...fallbackWorld,
          isFlipped: !fallbackWorld.isFlipped,
          globalLapCount: fallbackWorld.globalLapCount + 1
        };
        updatedWorld = fallbackWorld;
      }

      io.emit('world:updated', updatedWorld);
      res.json({ ok: true, world: updatedWorld });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};