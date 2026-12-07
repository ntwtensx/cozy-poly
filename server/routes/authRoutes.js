const crypto = require('crypto');
const express = require('express');
const mongoose = require('mongoose');
const Player = require('../models/Player');
const ActivityLog = require('../models/ActivityLog');
const { syncPlayerEnergy } = require('../engine/energySystem');

function hashPin(pin) {
  return crypto.createHash('sha256').update(`cozy_poly_pin_${pin}`).digest('hex');
}

module.exports = function createAuthRoutes(io) {
  const router = express.Router();

  // เข้าเมือง (สร้างตัวละครใหม่ หรือ ล็อกอินตัวเดิมด้วยชื่อ + PIN 4 หลัก)
  router.post('/enter', async (req, res) => {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ error: 'ฐานข้อมูล MongoDB ยังไม่เชื่อมต่อ' });
    }
    try {
      const rawName = String(req.body.username || '').trim();
      const rawPin = String(req.body.pin || '').trim();
      const avatarEmoji = String(req.body.avatarEmoji || '🦊');
      const avatarColor = String(req.body.avatarColor || '#D98A4E');

      if (rawName.length < 2 || rawName.length > 16) {
        return res.status(400).json({ error: 'กรุณาตั้งชื่อความยาว 2–16 ตัวอักษร' });
      }
      if (!/^\d{4}$/.test(rawPin)) {
        return res.status(400).json({ error: 'กรุณาใส่รหัส PIN ตัวเลข 4 หลัก' });
      }

      const usernameLower = rawName.toLowerCase();
      const pinHash = hashPin(rawPin);
      const now = new Date();

      let player = await Player.findOne({ usernameLower });
      let isNew = false;

      if (player) {
        if (player.pinHash !== pinHash) {
          return res.status(401).json({ error: 'ชื่อนี้มีผู้ใช้งานแล้ว หรือรหัส PIN 4 หลักไม่ถูกต้อง' });
        }
        syncPlayerEnergy(player, now);
        player.lastSeenAt = now;
        await player.save();
      } else {
        isNew = true;
        player = await Player.create({
          username: rawName,
          usernameLower,
          pinHash,
          avatarEmoji,
          avatarColor,
          position: 0,
          lastEnergyUpdate: now,
          lastSeenAt: now
        });

        const logDoc = await ActivityLog.create({
          type: 'join',
          actorId: player._id,
          actorName: player.username,
          actorColor: player.avatarColor,
          message: `${player.avatarEmoji} ${player.username} ย้ายเข้ามาอยู่ในเมือง Cozy Poly แล้ว!`
        });

        io.emit('player:joined', {
          player: player.toPublic(null),
          log: logDoc.toObject()
        });
      }

      const { nextRegenAt } = syncPlayerEnergy(player, now);
      return res.json({
        ok: true,
        isNew,
        player: player.toPublic(nextRegenAt)
      });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  });

  // ดึงข้อมูลตัวละครตัวเอง + อัปเดตพลังงานรีเจนล่าสุด
  router.get('/me/:playerId', async (req, res) => {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ error: 'ฐานข้อมูลยังไม่พร้อม' });
    }
    try {
      const player = await Player.findById(req.params.playerId);
      if (!player) return res.status(404).json({ error: 'ไม่พบผู้เล่น' });

      const now = new Date();
      const { changed, nextRegenAt } = syncPlayerEnergy(player, now);
      player.lastSeenAt = now;
      if (changed) await player.save();

      return res.json({ ok: true, player: player.toPublic(nextRegenAt) });
    } catch (err) {
      return res.status(400).json({ error: 'รหัสผู้เล่นไม่ถูกต้อง' });
    }
  });

  return router;
};