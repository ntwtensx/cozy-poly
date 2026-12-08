const mongoose = require('mongoose');

const VaultHouseSchema = new mongoose.Schema({
  tileIndex: { type: Number, required: true },
  tier: { type: Number, default: 1 },
  prevOwnerName: { type: String, default: '' }
}, { _id: false });

const WorldStateSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'main_world' },
  isFlipped: { type: Boolean, default: false },
  globalLapCount: { type: Number, default: 0 },
  jackpotPot: { type: Number, default: 5000 },
  blackHoleVault: { type: [VaultHouseSchema], default: [] }
}, { timestamps: true });

module.exports = mongoose.model('WorldState', WorldStateSchema);