const mongoose = require('mongoose');

const TileStateSchema = new mongoose.Schema({
  tileIndex: { type: Number, required: true, unique: true, min: 0, max: 39 },
  ownerName: { type: String, default: null },
  tier: { type: Number, default: 0 },
  occupantName: { type: String, default: null }
}, { timestamps: true });

module.exports = mongoose.model('TileState', TileStateSchema);