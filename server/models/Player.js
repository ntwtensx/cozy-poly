const mongoose = require('mongoose');
const gameRules = require('../config/gameRules');

function makeGradient(c1, c2, angle = 135) {
  const start = c1 || '#D98A4E';
  const end = c2 || start;
  const deg = Number.isFinite(Number(angle)) ? Number(angle) : 135;
  return `linear-gradient(${deg}deg, ${start} 0%, ${end} 100%)`;
}

const PlayerSchema = new mongoose.Schema({
  username: { type: String, required: true, trim: true },
  usernameLower: { type: String, required: true, unique: true, lowercase: true, trim: true },
  pinHash: { type: String, required: true },
  avatarEmoji: { type: String, default: '🦊' },
  avatarColor: { type: String, default: '#D98A4E' },
  avatarColor2: { type: String, default: '#E8B86D' },
  avatarAngle: { type: Number, default: 135 },
  avatarGradient: { type: String, default: 'linear-gradient(135deg, #D98A4E 0%, #E8B86D 100%)' },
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
  const c1 = this.avatarColor || '#D98A4E';
  const c2 = this.avatarColor2 || c1;
  const angle = typeof this.avatarAngle === 'number' ? this.avatarAngle : 135;
  const gradient = this.avatarGradient || makeGradient(c1, c2, angle);

  return {
    _id: String(this._id),
    username: this.username,
    avatarEmoji: this.avatarEmoji,
    avatarColor: c1,
    avatarColor2: c2,
    avatarAngle: angle,
    avatarGradient: gradient,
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