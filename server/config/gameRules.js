module.exports = {
  gameName: 'Cozy Poly',
  maxRollEnergy: 10,
  energyRegenMinutes: 15,
  startMoney: 10000,
  passStartBonus: 2000,
  lapsPerWorldFlip: 3,
  bonksForFreeRoll: 3,
  islandBonusMoney: 1000,
  islandBonusEnergy: 1,
  forestDebtReliefPercent: 20,
  jackpotBasePot: 1500,
  jackpotTaxPercent: 10,

  // แลนด์มาร์ก 5 ขั้น
  landmarkMaxTier: 5,
  landmarkTollPercentPerTier: 15, // 15% * tier (15%, 30%, 45%, 60%, 75%)
  landmarkSelfUpgradeChance: 0.5, // 50% อัปขั้นหรือรับโบนัส / 50% เสียไป (ขายหรือสุ่มยกให้)
  landmarkPayTollChance: 0.5,     // 50% จ่ายค่าผ่านทาง / 50% ขึ้นศาล 3 แบบ
  minDebtTollFee: 350,            // ค่าผ่านทางขั้นต่ำต่อขั้นกรณีผู้มาเยือนกำลังติดหนี้

  // โซนบ้าน 3 ขั้น
  houseMaxTier: 3,
  houseRentRatePerTier: 0.24,     // baseValue * 0.24 * tier
  houseBlockBonusMultiplier: 1.5, // โบนัสคูณ 1.5x เมื่อครองครบ 3 หลังติดกันในบล็อกเดียวกัน
  houseSelfUpgradeChance: 0.7,    // 70% อัปขั้นหรือรีโนเวท / 30% เบื่อบ้าน
  housePayRentChance: 0.75        // 75% จ่ายค่าเช่า / 25% ดีลชุมชน
};