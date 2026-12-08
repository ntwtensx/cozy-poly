const crypto = require('crypto');
const express = require('express');
const mongoose = require('mongoose');
const Player = require('../models/Player');
const TileState = require('../models/TileState');
const ActivityLog = require('../models/ActivityLog');
const { syncPlayerEnergy } = require('../engine/energySystem');

function hashPin(pin) {
  return crypto.createHash('sha256').update(`cozy_poly_pin_${pin}`).digest('hex');
}

function sanitizeHex(val, fallback) {
  const s = String(val || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallback;
}

function sanitizeAngle(val, fallback = 135) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(360, Math.round(num)));
}

function buildGradient(c1, c2, angle) {
  return `linear-gradient(${angle}deg, ${c1} 0%, ${c2} 100%)`;
}

module.exports = function createAuthRoutes(io) {
  const router = express.Router();

  // ดึงรายชื่อบัญชีทั้งหมดที่เคยสร้างไว้ เพื่อให้ผู้เล่นคลิกเลือกแล้วกรอก PIN 4 หลักเข้าเล่นได้เลย
  router.get('/accounts', async (req, res) => {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ ok: true, accounts: [] });
    }
    try {
      const players = await Player.find({}).sort({ lastSeenAt: -1 }).limit(100);
      const accounts = players.map((p) => {
        const pub = p.toPublic(null);
        return {
          _id: pub._id,
          username: pub.username,
          avatarEmoji: pub.avatarEmoji,
          avatarColor: pub.avatarColor,
          avatarColor2: pub.avatarColor2,
          avatarAngle: pub.avatarAngle,
          avatarGradient: pub.avatarGradient,
          money: pub.money,
          position: pub.position,
          lastSeenAt: pub.lastSeenAt
        };
      });
      return res.json({ ok: true, accounts });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  });

  // เข้าเมือง (ล็อกอินบัญชีเดิมด้วยชื่อ/ID + PIN 4 หลัก หรือ สร้างบัญชีใหม่พร้อมเฉดไล่สีอิสระ)
  router.post('/enter', async (req, res) => {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ error: 'ฐานข้อมูล MongoDB ยังไม่เชื่อมต่อ' });
    }
    try {
      const mode = String(req.body.mode || 'auto'); // 'login' | 'register' | 'auto'
      const rawName = String(req.body.username || '').trim();
      const rawPin = String(req.body.pin || '').trim();
      const playerId = req.body.playerId ? String(req.body.playerId).trim() : null;

      if (!/^\d{4}$/.test(rawPin)) {
        return res.status(400).json({ error: 'กรุณาใส่รหัส PIN ตัวเลข 4 หลัก' });
      }

      const pinHash = hashPin(rawPin);
      const now = new Date();

      let player = null;
      if (playerId) {
        player = await Player.findById(playerId);
        if (!player) {
          return res.status(404).json({ error: 'ไม่พบบัญชีที่เลือก กรุณาลองใหม่' });
        }
      } else {
        if (rawName.length < 2 || rawName.length > 16) {
          return res.status(400).json({ error: 'กรุณาตั้งชื่อความยาว 2–16 ตัวอักษร' });
        }
        player = await Player.findOne({ usernameLower: rawName.toLowerCase() });
      }

      let isNew = false;

      if (player) {
        if (mode === 'register') {
          return res.status(409).json({ error: 'ชื่อนี้มีบัญชีอยู่แล้ว กรุณาสลับไปหน้า "บัญชีเดิม" เพื่อกรอก PIN เข้าเล่น' });
        }
        if (player.pinHash !== pinHash) {
          return res.status(401).json({ error: 'รหัส PIN 4 หลักไม่ถูกต้อง' });
        }
        syncPlayerEnergy(player, now);
        player.lastSeenAt = now;
        await player.save();
      } else {
        if (mode === 'login') {
          return res.status(404).json({ error: 'ไม่พบบัญชีนี้ในระบบ' });
        }
        isNew = true;
        const avatarEmoji = String(req.body.avatarEmoji || '🦊');
        const avatarColor = sanitizeHex(req.body.avatarColor, '#D98A4E');
        const avatarColor2 = sanitizeHex(req.body.avatarColor2, '#E8B86D');
        const avatarAngle = sanitizeAngle(req.body.avatarAngle, 135);
        const avatarGradient = buildGradient(avatarColor, avatarColor2, avatarAngle);

        player = await Player.create({
          username: rawName,
          usernameLower: rawName.toLowerCase(),
          pinHash,
          avatarEmoji,
          avatarColor,
          avatarColor2,
          avatarAngle,
          avatarGradient,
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

  // ปรับแต่งเฉดไล่สีและอวตารได้ทุกเมื่อ พร้อมอัปเดตสีบ้าน/แลนด์มาร์กทั้งหมดของตัวเองบนกระดานแบบเรียลไทม์
  router.patch('/appearance/:playerId', async (req, res) => {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ error: 'ฐานข้อมูลยังไม่พร้อม' });
    }
    try {
      const player = await Player.findById(req.params.playerId);
      if (!player) return res.status(404).json({ error: 'ไม่พบผู้เล่น' });

      const avatarEmoji = req.body.avatarEmoji ? String(req.body.avatarEmoji) : player.avatarEmoji;
      const avatarColor = sanitizeHex(req.body.avatarColor, player.avatarColor || '#D98A4E');
      const avatarColor2 = sanitizeHex(req.body.avatarColor2, player.avatarColor2 || avatarColor);
      const avatarAngle = sanitizeAngle(req.body.avatarAngle, player.avatarAngle ?? 135);
      const avatarGradient = buildGradient(avatarColor, avatarColor2, avatarAngle);

      player.avatarEmoji = avatarEmoji;
      player.avatarColor = avatarColor;
      player.avatarColor2 = avatarColor2;
      player.avatarAngle = avatarAngle;
      player.avatarGradient = avatarGradient;
      await player.save();

      // อัปเดตบ้านและแลนด์มาร์กทั้งหมดที่ผู้เล่นนี้เป็นเจ้าของให้เปลี่ยนเฉดไล่สีตามทันที
      await TileState.updateMany(
        { ownerId: player._id },
        {
          $set: {
            ownerEmoji: avatarEmoji,
            ownerColor: avatarColor,
            ownerColor2: avatarColor2,
            ownerGradient: avatarGradient
          }
        }
      );

      const affectedTiles = await TileState.find({ ownerId: player._id }).lean();
      const { nextRegenAt } = syncPlayerEnergy(player, new Date());
      const publicPlayer = player.toPublic(nextRegenAt);

      io.emit('player:updated', {
        player: publicPlayer,
        affectedTiles
      });

      return res.json({
        ok: true,
        player: publicPlayer,
        affectedTiles
      });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  });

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