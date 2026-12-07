const gameRules = require('../config/gameRules');

function getRegenIntervalMs() {
  if (typeof gameRules.energyRegenSeconds === 'number' && gameRules.energyRegenSeconds > 0) {
    return gameRules.energyRegenSeconds * 1000;
  }
  return (gameRules.energyRegenMinutes || 15) * 60 * 1000;
}

function syncPlayerEnergy(player, now = new Date()) {
  const maxEnergy = gameRules.maxRollEnergy;
  const regenMs = getRegenIntervalMs();

  if (player.rollEnergy >= maxEnergy) {
    return { changed: false, nextRegenAt: null };
  }

  const lastUpdate = player.lastEnergyUpdate ? new Date(player.lastEnergyUpdate) : now;
  const elapsed = Math.max(0, now.getTime() - lastUpdate.getTime());
  const gained = Math.floor(elapsed / regenMs);

  let changed = false;
  if (gained > 0) {
    const nextEnergy = Math.min(maxEnergy, player.rollEnergy + gained);
    player.rollEnergy = nextEnergy;
    if (nextEnergy >= maxEnergy) {
      player.lastEnergyUpdate = now;
    } else {
      player.lastEnergyUpdate = new Date(lastUpdate.getTime() + gained * regenMs);
    }
    changed = true;
  }

  const nextRegenAt =
    player.rollEnergy >= maxEnergy
      ? null
      : new Date(new Date(player.lastEnergyUpdate).getTime() + regenMs);

  return { changed, nextRegenAt };
}

module.exports = { syncPlayerEnergy };