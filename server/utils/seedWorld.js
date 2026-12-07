const WorldState = require('../models/WorldState');
const TileState = require('../models/TileState');

async function seedWorld() {
  await WorldState.findOneAndUpdate(
    { key: 'main_world' },
    { $setOnInsert: { key: 'main_world', isFlipped: false, globalLapCount: 0, jackpotPot: 5000 } },
    { upsert: true, new: true }
  );

  const count = await TileState.countDocuments();
  if (count < 40) {
    const ops = Array.from({ length: 40 }, (_, tileIndex) => ({
      updateOne: {
        filter: { tileIndex },
        update: { $setOnInsert: { tileIndex, ownerName: null, tier: 0, occupantName: null } },
        upsert: true
      }
    }));
    await TileState.bulkWrite(ops);
    console.log('[Seed] Initialized 40 board tiles in MongoDB.');
  }
}

module.exports = seedWorld;