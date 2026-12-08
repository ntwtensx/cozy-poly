const mongoose = require('mongoose');

const BoardItemSchema = new mongoose.Schema({
  type: { type: String, enum: ['banana', 'cat_trap', 'lost_wallet', 'cookie_tin'], required: true },
  amount: { type: Number, default: 0 },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
  ownerName: { type: String, default: null },
  ownerColor: { type: String, default: null },
  ownerEmoji: { type: String, default: null },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });

const TileStateSchema = new mongoose.Schema({
  tileIndex: { type: Number, required: true, unique: true, min: 0, max: 39 },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
  ownerName: { type: String, default: null },
  ownerColor: { type: String, default: null },
  ownerColor2: { type: String, default: null },
  ownerGradient: { type: String, default: null },
  ownerEmoji: { type: String, default: null },
  tier: { type: Number, default: 0 },
  occupantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
  occupantName: { type: String, default: null },
  boardItem: { type: BoardItemSchema, default: null }
}, { timestamps: true });

module.exports = mongoose.model('TileState', TileStateSchema);