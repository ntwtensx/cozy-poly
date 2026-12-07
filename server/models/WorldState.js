const mongoose = require('mongoose');

const WorldStateSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'main_world' },
  isFlipped: { type: Boolean, default: false },
  globalLapCount: { type: Number, default: 0 },
  jackpotPot: { type: Number, default: 5000 }
}, { timestamps: true });

module.exports = mongoose.model('WorldState', WorldStateSchema);