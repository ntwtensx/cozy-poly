module.exports = {
  gameName: 'Cozy Poly',
  maxRollEnergy: 10,
  energyRegenSeconds: 1,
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
  landmarkTollPercentPerTier: 15,
  landmarkSelfUpgradeChance: 0.5,
  landmarkPayTollChance: 0.5,
  minDebtTollFee: 350,

  // โซนบ้าน 3 ขั้น + คอมโบป่วนทุกก้าว
  houseMaxTier: 3,
  houseRentRatePerTier: 0.24,
  houseBlockBonusMultiplier: 1.5,
  houseSelfUpgradeChance: 0.7,
  housePayRentChance: 0.75,
  houseComboEventChance: 0.65, // โอกาสเกิดอีเวนต์ป่วนพ่วงเมื่อเดินตกช่องบ้าน (65%)

  // ตระกูลหลุมดำ & ไอเทม/กับดักบนกระดาน 3D
  blackHoleMaxSteal: 4,
  blackHoleVaultCap: 6,
  bananaSlipSteps: 4,
  catTrapStealPercent: 15,
  catTrapMinSteal: 500,
  cookieMatureMultiplier: 1.25
};