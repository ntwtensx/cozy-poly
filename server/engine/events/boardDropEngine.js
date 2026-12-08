const Player = require('../../models/Player');
const TileState = require('../../models/TileState');
const gameRules = require('../../config/gameRules');
const { TILES } = require('../../config/boardConfig');

const CORNER_INDICES = new Set([0, 10, 20, 30]);

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// วางกับดักหรือไอเทมลงบนช่องกระดานจริง (เลือกช่องที่ยังไม่มีไอเทมวางอยู่)
async function placeBoardItemOnTile(itemPayload, preferredIndex = null) {
  if (
    typeof preferredIndex === 'number' &&
    preferredIndex > 0 &&
    preferredIndex < 40 &&
    !CORNER_INDICES.has(preferredIndex)
  ) {
    const prefDoc = await TileState.findOne({ tileIndex: preferredIndex });
    if (prefDoc && !prefDoc.boardItem) {
      prefDoc.boardItem = itemPayload;
      await prefDoc.save();
      return prefDoc.toObject();
    }
  }

  const candidates = await TileState.find({
    tileIndex: { $nin: [0, 10, 20, 30] },
    boardItem: null
  });

  if (candidates.length === 0) {
    // ถ้าช่องเต็มหมด สุ่มทับช่องที่ไม่ได้เป็นมุม
    const fallbackIdx = pickRandom(
      Array.from({ length: 39 }, (_, i) => i + 1).filter((idx) => !CORNER_INDICES.has(idx))
    );
    const doc = await TileState.findOneAndUpdate(
      { tileIndex: fallbackIdx },
      { $set: { boardItem: itemPayload } },
      { new: true }
    );
    return doc ? doc.toObject() : null;
  }

  const chosen = pickRandom(candidates);
  chosen.boardItem = itemPayload;
  await chosen.save();
  return chosen.toObject();
}

// ตรวจสอบและทำงานเมื่อผู้เล่นเดินมาเหยียบช่องที่มีกับดักหรือของตกอยู่
async function resolveBoardItemOnLanding(player, tileDoc, world) {
  const item = tileDoc?.boardItem;
  if (!item || !item.type) return null;

  const tileMeta = TILES[tileDoc.tileIndex];
  const isOwner = item.ownerId && String(item.ownerId) === String(player._id);

  // 1. 🍌 เปลือกกล้วย: คนวางเดินผ่านไม่ลื่น แต่คนอื่นลื่นถอยหลัง 4 ช่อง!
  if (item.type === 'banana') {
    if (isOwner) return null;

    tileDoc.boardItem = null;
    await tileDoc.save();

    const slipSteps = gameRules.bananaSlipSteps || 4;
    let slipDest = (tileDoc.tileIndex - slipSteps + 40) % 40;

    // หาช่องว่างใกล้ที่สุดถอยหลัง (กันยืนทับคนอื่น)
    for (let offset = 0; offset < slipSteps; offset += 1) {
      const tryIdx = (tileDoc.tileIndex - (slipSteps - offset) + 40) % 40;
      if (tryIdx === 0) {
        slipDest = 0;
        break;
      }
      const checkDoc = await TileState.findOne({ tileIndex: tryIdx }).lean();
      if (!checkDoc?.occupantId || String(checkDoc.occupantId) === String(player._id)) {
        slipDest = tryIdx;
        break;
      }
    }

    // ย้ายตำแหน่งและอัปเดตสิทธิ์ยึดช่อง
    tileDoc.occupantId = null;
    tileDoc.occupantName = null;
    await tileDoc.save();

    player.position = slipDest;
    const affectedTiles = [tileDoc.toObject()];

    if (slipDest !== 0) {
      const destDoc = await TileState.findOneAndUpdate(
        { tileIndex: slipDest },
        { $set: { occupantId: player._id, occupantName: player.username } },
        { new: true }
      );
      if (destDoc) affectedTiles.push(destDoc.toObject());
    }

    const placerLabel = item.ownerName ? `ฝีมือ ${item.ownerName}` : 'ปริศนา';
    return {
      stopTileEvent: true, // ลื่นหลุดจากช่องนี้แล้ว ไม่คิดอีเวนต์ช่องเดิม
      logType: 'trap',
      moneyDelta: 0,
      slippedTo: slipDest,
      affectedPlayers: [],
      affectedTiles,
      headline: `ว้ายยย! ${player.username} เหยียบเปลือกกล้วยลื่นถอยหลังไปช่อง #${slipDest}!`,
      detail: `เปลือกกล้วย (${placerLabel}) ที่ช่อง #${tileDoc.tileIndex} ทำไถลพรืด!`,
      eventCard: {
        kind: 'trap_banana',
        badge: 'กับดักพื้นกระดาน • เปลือกกล้วย',
        title: 'เหยียบเปลือกกล้วยลื่นไถล!',
        subtitle: `วางดักไว้โดย ${item.ownerEmoji || '🍌'} ${item.ownerName || 'ผู้หวังดี'}`,
        description: `ก้าวลงช่อง #${tileDoc.tileIndex} (${tileMeta.name}) ได้ไม่ทันตั้งตัวก็ลื่นเปลือกกล้วยไถลถอยหลังไปจอดที่ช่อง #${slipDest} (${TILES[slipDest].name}) ทันที!`,
        accent: '#D49A2A',
        soft: '#FEF5D6',
        steps: [
          ['🍌', 'เปลือกกล้วย!', `วางดักที่ช่อง #${tileDoc.tileIndex}`, 'tax'],
          ['💨', 'ลื่นพรืด!', `ถอยหลัง ${slipSteps} ช่อง`, 'divide'],
          ['📍', `จอดช่อง #${slipDest}`, TILES[slipDest].name, 'zero']
        ],
        pills: [`ถอยหลังไปช่อง #${slipDest}`, `ฝีมือ ${item.ownerName || 'ปริศนา'}`]
      }
    };
  }

  // 2. 🐈 แมวส้มดักปล้น: คนวางรอด คนอื่นโดนตะปบฉกเงินส่งกลับให้คนวาง!
  if (item.type === 'cat_trap') {
    if (isOwner) return null;

    tileDoc.boardItem = null;
    await tileDoc.save();

    const pct = gameRules.catTrapStealPercent || 15;
    const minSteal = gameRules.catTrapMinSteal || 500;
    const stolen =
      player.money > 0
        ? Math.min(4500, Math.max(minSteal, Math.round((player.money * pct) / 100)))
        : minSteal;
    const tax = Math.floor(stolen * (gameRules.jackpotTaxPercent / 100));
    const netToPlacer = stolen - tax;

    player.money -= stolen;
    world.jackpotPot = (world.jackpotPot || 0) + tax;

    const affectedPlayers = [];
    let placerName = item.ownerName || 'แมวส้มเจ้าถิ่น';
    if (item.ownerId) {
      const placer = await Player.findById(item.ownerId);
      if (placer) {
        placer.money += netToPlacer;
        await placer.save();
        affectedPlayers.push(placer);
        placerName = placer.username;
      }
    }

    return {
      stopTileEvent: false,
      logType: 'trap',
      moneyDelta: -stolen,
      affectedPlayers,
      affectedTiles: [tileDoc.toObject()],
      headline: `เมี๊ยว! ${player.username} โดนแมวส้มของ ${placerName} ดักปล้น -${stolen.toLocaleString()} ฿!`,
      detail: `แมวส้มคาบเงิน +${netToPlacer.toLocaleString()} ฿ วิ่งกลับไปฝาก ${placerName} (กองกลาง +${tax.toLocaleString()} ฿)`,
      comboSection: {
        badge: 'กับดักพื้นกระดาน • แมวส้มดักปล้น',
        icon: '🐈',
        title: `โดนแมวส้มของ ${placerName} ตะปบ -${stolen.toLocaleString()} ฿!`,
        description: `แมวส้มซุ่มอยู่ช่อง #${tileDoc.tileIndex} กระโดดฉกเหรียญ ${pct}% คาบไปให้เจ้าของทันที!`,
        accent: '#C95B49',
        soft: '#FCE8E4'
      }
    };
  }

  // 3. 👛 กระเป๋าตังค์หล่น: ใครเดินมาตกเก็บเงินสดยกซอง!
  if (item.type === 'lost_wallet') {
    const loot = Math.max(300, Number(item.amount || 800));
    tileDoc.boardItem = null;
    await tileDoc.save();

    player.money += loot;
    const prevOwner = item.ownerName || 'เศรษฐีปริศนา';

    return {
      stopTileEvent: false,
      logType: 'bonus',
      moneyDelta: loot,
      affectedPlayers: [],
      affectedTiles: [tileDoc.toObject()],
      headline: `หวานเจี๊ยบ! ${player.username} เก็บกระเป๋าตังค์หล่นของ ${prevOwner} รับ +${loot.toLocaleString()} ฿!`,
      detail: `เก็บได้จากพื้นช่อง #${tileDoc.tileIndex} (${tileMeta.name}) เต็มกระเป๋า`,
      comboSection: {
        badge: 'สมบัติตกบนกระดาน • กระเป๋าตังค์หล่น',
        icon: '👛',
        title: `เก็บกระเป๋าตังค์ของ ${prevOwner} รับ +${loot.toLocaleString()} ฿!`,
        description: `เจอตกอยู่บนพื้นช่อง #${tileDoc.tileIndex} พอดี ก้มหยิบเข้ากระเป๋าแบบเนียนๆ!`,
        accent: '#2A9D8F',
        soft: '#DCF5F0'
      }
    };
  }

  // 4. 🍪 กระป๋องคุกกี้แดงฝังดิน: ขุดเจอรับเงินงอกเงย x1.25!
  if (item.type === 'cookie_tin') {
    const baseAmt = Math.max(300, Number(item.amount || 800));
    const matured = Math.round(baseAmt * (gameRules.cookieMatureMultiplier || 1.25));
    tileDoc.boardItem = null;
    await tileDoc.save();

    player.money += matured;
    const prevOwner = item.ownerName || 'นักสะสมปริศนา';

    return {
      stopTileEvent: false,
      logType: 'bonus',
      moneyDelta: matured,
      affectedPlayers: [],
      affectedTiles: [tileDoc.toObject()],
      headline: `ขุดเจอสมบัติ! ${player.username} เปิดกระป๋องคุกกี้แดงของ ${prevOwner} รับ +${matured.toLocaleString()} ฿!`,
      detail: `เงินฝังดิน ${baseAmt.toLocaleString()} ฿ งอกเงยเป็น ×1.25 ที่ช่อง #${tileDoc.tileIndex}`,
      comboSection: {
        badge: 'สมบัติฝังดิน • กระป๋องคุกกี้แดง ×1.25',
        icon: '🍪',
        title: `ขุดเจอกระป๋องคุกกี้แดงรับ +${matured.toLocaleString()} ฿!`,
        description: `ของที่ ${prevOwner} ฝังลืมไว้ใต้ช่อง #${tileDoc.tileIndex} ออกดอกออกผลเป็น ×1.25 เท่า!`,
        accent: '#D98A4E',
        soft: '#FDECD8'
      }
    };
  }

  return null;
}

module.exports = {
  placeBoardItemOnTile,
  resolveBoardItemOnLanding
};