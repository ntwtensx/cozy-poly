const mongoose = require('mongoose');
const gameRules = require('../config/gameRules');

const PlayerSchema = new mongoose.Schema({
  username: { type: String, required: true, trim: true },
  usernameLower: { type: String, required: true, unique: true, lowercase: true, trim: true },
  pinHash: { type: String, required: true },
  avatarEmoji: { type: String, default: '🦊' },
  avatarColor: { type: String, default: '#D98A4E' },
  money: { type: Number, default: gameRules.startMoney },
  position: { type: Number, default: 0, min: 0, max: 39 },
  rollEnergy: { type: Number, default: gameRules.maxRollEnergy },
  lastEnergyUpdate: { type: Date, default: Date.now },
  bonkCount: { type: Number, default: 0 },
  freeTravelTickets: { type: Number, default: 0 },
  shields: { type: Number, default: 0 },
  totalRolls: { type: Number, default: 0 },
  lastSeenAt: { type: Date, default: Date.now }
}, { timestamps: true });

PlayerSchema.methods.toPublic = function toPublic(nextRegenAt = null) {
  return {
    _id: String(this._id),
    username: this.username,
    avatarEmoji: this.avatarEmoji,
    avatarColor: this.avatarColor,
    money: this.money,
    position: this.position,
    rollEnergy: this.rollEnergy,
    lastEnergyUpdate: this.lastEnergyUpdate,
    nextRegenAt,
    bonkCount: this.bonkCount,
    freeTravelTickets: this.freeTravelTickets,
    shields: this.shields,
    totalRolls: this.totalRolls,
    lastSeenAt: this.lastSeenAt
  };
};

module.exports = mongoose.model('Player', PlayerSchema);