const mongoose = require('mongoose');

const ActivityLogSchema = new mongoose.Schema({
  type: { type: String, default: 'roll' }, // join | roll | bonk | warp | world_flip | bonus
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
  actorName: { type: String, default: 'ระบบ' },
  actorColor: { type: String, default: '#8C7A6B' },
  message: { type: String, required: true },
  deltaMoney: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('ActivityLog', ActivityLogSchema);