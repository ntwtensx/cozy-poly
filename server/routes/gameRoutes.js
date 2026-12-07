const express = require('express');
const mongoose = require('mongoose');
const WorldState = require('../models/WorldState');
const TileState = require('../models/TileState');
const Player = require('../models/Player');
const ActivityLog = require('../models/ActivityLog');
const gameRules = require('../config/gameRules');
const { TILES } = require('../config/boardConfig');
const { syncPlayerEnergy } = require('../engine/energySystem');
const { executeRoll } = require('../engine/movementEngine');

let fallbackWorld = { isFlipped: false, globalLapCount: 0, jackpotPot: 5000 };

module.exports = function createGameRoutes(io) {
  const router = express.Router();

  router.get('/bootstrap', async (req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    try {
      if (dbConnected) {
        const now = new Date();
        const [world, tiles, playersDocs, logs] = await Promise.all([
          WorldState.findOne({ key: 'main_world' }).lean(),
          TileState.find({}).sort({ tileIndex: 1 }).lean(),
          Player.find({}).sort({ money: -1 }).limit(50),
          ActivityLog.find({}).sort({ createdAt: -1 }).limit(25).lean()
        ]);

        const players = playersDocs.map((p) => {
          const { nextRegenAt } = syncPlayerEnergy(p, now);
          return p.toPublic(nextRegenAt);
        });

        return res.json({
          dbConnected: true,
          rules: gameRules,
          board: TILES,
          world: world || fallbackWorld,
          tiles,
          players,
          logs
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
        tiles: emptyTiles,
        players: [],
        logs: []
      });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  });

  router.post('/roll', async (req, res) => {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ error: 'ฐานข้อมูล MongoDB ยังไม่เชื่อมต่อ' });
    }
    try {
      const { playerId } = req.body;
      if (!playerId) return res.status(400).json({ error: 'กรุณาเข้าเมืองก่อนทอยลูกเต๋า' });

      const result = await executeRoll(playerId, io);
      return res.json(result);
    } catch (err) {
      return res.status(err.status || 500).json({
        error: err.message,
        nextRegenAt: err.nextRegenAt || null
      });
    }
  });

  router.post('/demo-flip', async (req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    try {
      let updatedWorld;
      if (dbConnected) {
        const current = await WorldState.findOne({ key: 'main_world' });
        const nextFlip = current ? !current.isFlipped : true;
        updatedWorld = await WorldState.findOneAndUpdate(
          { key: 'main_world' },
          { $set: { isFlipped: nextFlip } },
          { upsert: true, new: true }
        ).lean();
      } else {
        fallbackWorld = { ...fallbackWorld, isFlipped: !fallbackWorld.isFlipped };
        updatedWorld = fallbackWorld;
      }

      io.emit('world:updated', updatedWorld);
      return res.json({ ok: true, world: updatedWorld });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  });

  return router;
};