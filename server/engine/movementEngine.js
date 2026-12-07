const Player = require('../models/Player');
const TileState = require('../models/TileState');
const WorldState = require('../models/WorldState');
const ActivityLog = require('../models/ActivityLog');
const gameRules = require('../config/gameRules');
const { TILES } = require('../config/boardConfig');
const { syncPlayerEnergy } = require('./energySystem');

// คิวล็อกฝั่ง Server กันผู้เล่น 2 คนทอยลงช่องเดียวกันในเสี้ยววินาทีเดียวกัน
let actionQueue = Promise.resolve();

function enqueueAction(task) {
  const run = actionQueue.then(task, task);
  actionQueue = run.catch(() => {});
  return run;
}

function rollDie() {
  return Math.floor(Math.random() * 6) + 1;
}

async function executeRoll(playerId, io) {
  return enqueueAction(async () => {
    const now = new Date();
    const player = await Player.findById(playerId);
    if (!player) {
      const err = new Error('ไม่พบข้อมูลตัวละคร กรุณาเข้าเมืองใหม่อีกครั้ง');
      err.status = 404;
      throw err;
    }

    // 1. คำนวณพลังงานเต๋าล่าสุด
    const { nextRegenAt: beforeRegen } = syncPlayerEnergy(player, now);
    if (player.rollEnergy < 1) {
      const err = new Error('พลังงานลูกเต๋าหมดแล้ว รอรีเจนสักครู่นะ');
      err.status = 400;
      err.nextRegenAt = beforeRegen;
      throw err;
    }

    const wasAtOrAboveMax = player.rollEnergy >= gameRules.maxRollEnergy;
    player.rollEnergy -= 1;
    if (wasAtOrAboveMax && player.rollEnergy < gameRules.maxRollEnergy) {
      player.lastEnergyUpdate = now;
    }

    // 2. ทอยลูกเต๋า 2 ลูก
    const d1 = rollDie();
    const d2 = rollDie();
    const steps = d1 + d2;
    const isDouble = d1 === d2;

    let energyDelta = -1;
    if (isDouble) {
      player.rollEnergy += 1;
      energyDelta += 1;
    }

    player.totalRolls = (player.totalRolls || 0) + 1;
    player.lastSeenAt = now;

    const fromPos = player.position;
    const rawTarget = fromPos + steps;
    const passedStart = rawTarget >= 40;
    const targetPos = rawTarget % 40;

    // สร้างเส้นทางเดินทีละช่องสำหรับอนิเมชั่นฝั่ง React
    const path = [];
    for (let s = 1; s <= steps; s += 1) {
      path.push((fromPos + s) % 40);
    }

    const world = await WorldState.findOneAndUpdate(
      { key: 'main_world' },
      { $setOnInsert: { key: 'main_world', isFlipped: false, globalLapCount: 0, jackpotPot: 5000 } },
      { upsert: true, new: true }
    );

    const targetTileMeta = TILES[targetPos];
    let collided = false;
    let blockerName = null;
    let bonkBonusTriggered = false;
    let worldFlipped = false;
    let warped = false;
    let warpTo = null;
    let swappedPlayer = null;
    let moneyDelta = 0;
    let logType = 'roll';
    let headline = `${player.username} ทอยได้ ${d1} + ${d2} (${steps} ช่อง)`;
    let detail = `เดินมาถึงช่อง #${targetPos} ${targetTileMeta.name}`;

    // 3. ตรวจสอบการชน (Collision Check) เฉพาะช่อง 1-39 (ช่อง 0 เป็น Safe Hub ยืนซ้อนได้)
    if (targetPos !== 0) {
      const targetTileState = await TileState.findOne({ tileIndex: targetPos });
      if (targetTileState && targetTileState.occupantId && String(targetTileState.occupantId) !== String(player._id)) {
        // ตรวจสอบว่าผู้เล่นที่ยืนขวางอยู่ตำแหน่งนั้นจริง (กันล็อกค้าง)
        const blocker = await Player.findById(targetTileState.occupantId);
        if (blocker && blocker.position === targetPos) {
          collided = true;
          blockerName = blocker.username;
        } else {
          // เคลียร์ล็อกค้างอัตโนมัติ
          targetTileState.occupantId = null;
          targetTileState.occupantName = null;
          await targetTileState.save();
        }
      }
    }

    if (collided) {
      // ชนแล้วดีดกลับจุดเดิม!
      logType = 'bonk';
      player.bonkCount = (player.bonkCount || 0) + 1;
      headline = `โป๊ก! ${player.username} ชน ${blockerName} เด้งกลับช่อง #${fromPos}`;
      detail = `แตะช่อง #${targetPos} ไม่ทัน (${player.bonkCount}/${gameRules.bonksForFreeRoll} แต้มหัวโขก)`;

      if (player.bonkCount >= gameRules.bonksForFreeRoll) {
        player.bonkCount = 0;
        player.rollEnergy += 1;
        energyDelta += 1;
        bonkBonusTriggered = true;
        detail = `ครบ ${gameRules.bonksForFreeRoll} แต้มหัวโขก! รับลูกเต๋าปลอบใจฟรี +1 ลูก`;
      }
    } else {
      // ไม่ชน -> ย้ายตำแหน่งและอัปเดตสิทธิ์ยึดช่อง
      if (fromPos !== 0) {
        await TileState.updateOne(
          { tileIndex: fromPos, occupantId: player._id },
          { $set: { occupantId: null, occupantName: null } }
        );
      }

      player.position = targetPos;
      if (targetPos !== 0) {
        await TileState.updateOne(
          { tileIndex: targetPos },
          { $set: { occupantId: player._id, occupantName: player.username } }
        );
      }

      // เช็กผ่านจุดเริ่มต้น + สะสมรอบ World Flip
      if (passedStart) {
        player.money += gameRules.passStartBonus;
        moneyDelta += gameRules.passStartBonus;
        world.globalLapCount += 1;
        detail = `ผ่านจุดเริ่มต้นรับ +${gameRules.passStartBonus.toLocaleString()} ฿ • ถึง ${targetTileMeta.name}`;

        if (world.globalLapCount % gameRules.lapsPerWorldFlip === 0) {
          world.isFlipped = !world.isFlipped;
          worldFlipped = true;
          logType = 'world_flip';
          headline = `โลกพลิกกลับ! ${player.username} พาเมืองสลับมุมเกาะและป่า`;
        }
      }

      // 4. เช็กอีเวนต์มุมกระดานทั้ง 4
      if (targetPos === 10 && !world.isFlipped) {
        // เกาะชายหาดสวรรค์
        player.money += gameRules.islandBonusMoney;
        player.rollEnergy += gameRules.islandBonusEnergy;
        moneyDelta += gameRules.islandBonusMoney;
        energyDelta += gameRules.islandBonusEnergy;
        logType = 'bonus';
        detail = `พักร้อนเกาะชายหาดสวรรค์! รับ +${gameRules.islandBonusMoney.toLocaleString()} ฿ และเต๋า +${gameRules.islandBonusEnergy}`;
      } else if (targetPos === 30 && world.isFlipped) {
        // ป่าแห่งความร่มเย็น
        logType = 'bonus';
        if (player.money < 0) {
          const relief = Math.ceil(Math.abs(player.money) * (gameRules.forestDebtReliefPercent / 100));
          player.money += relief;
          moneyDelta += relief;
          detail = `ป่าแห่งความร่มเย็นเยียวยาหนี้ ลดหนี้ลง ${relief.toLocaleString()} ฿!`;
        } else {
          player.shields += 1;
          detail = 'ป่าแห่งความร่มเย็นมอบโล่กันฟ้องศาล +1 ชิ้น!';
        }
      } else if (targetPos === 20) {
        // มุม 3: เงินฟรีมีท่องเที่ยว
        const pot = world.jackpotPot || 0;
        player.money += pot;
        moneyDelta += pot;
        player.freeTravelTickets += 1;
        world.jackpotPot = gameRules.jackpotBasePot;
        logType = 'bonus';
        headline = `${player.username} กวาดเงินกองกลาง ${pot.toLocaleString()} ฿!`;
        detail = 'รับเงินกองกลางมุม 3 พร้อมตั๋วเที่ยวฟรี +1 ใบ';
      } else if ((targetPos === 10 && world.isFlipped) || (targetPos === 30 && !world.isFlipped)) {
        // มุมวาร์ป (10 <-> 30)
        warped = true;
        warpTo = targetPos === 10 ? 30 : 10;
        logType = 'warp';
        const warpReason = targetPos === 10 ? 'หลงป่าถูกวาร์ปไปมุม 4!' : 'พลัดเรือไปติดเกาะถูกวาร์ปไปมุม 2!';

        // เช็กว่าปลายทางวาร์ปมีคนยืนอยู่ไหม ถ้ามีให้สลับตำแหน่งกัน!
        const destTile = await TileState.findOne({ tileIndex: warpTo });
        if (destTile && destTile.occupantId && String(destTile.occupantId) !== String(player._id)) {
          const other = await Player.findById(destTile.occupantId);
          if (other && other.position === warpTo) {
            other.position = targetPos;
            await other.save();
            swappedPlayer = other;

            await TileState.updateOne(
              { tileIndex: targetPos },
              { $set: { occupantId: other._id, occupantName: other.username } }
            );
          } else {
            await TileState.updateOne(
              { tileIndex: targetPos },
              { $set: { occupantId: null, occupantName: null } }
            );
          }
        } else {
          await TileState.updateOne(
            { tileIndex: targetPos },
            { $set: { occupantId: null, occupantName: null } }
          );
        }

        player.position = warpTo;
        await TileState.updateOne(
          { tileIndex: warpTo },
          { $set: { occupantId: player._id, occupantName: player.username } }
        );

        headline = `${player.username} ${warpReason}`;
        detail = swappedPlayer
          ? `วาร์ปไปชน ${swappedPlayer.username} จึงสลับตำแหน่งกันทันที!`
          : `ถูกส่งตัวไปยังช่อง #${warpTo} ทันที`;
      }
    }

    if (isDouble && !collided) {
      detail = `ทอยเบิ้ล ${d1}-${d2} คืนเต๋าฟรี +1! • ${detail}`;
    }

    await Promise.all([player.save(), world.save()]);

    const { nextRegenAt } = syncPlayerEnergy(player, now);
    const logDoc = await ActivityLog.create({
      type: logType,
      actorId: player._id,
      actorName: player.username,
      actorColor: player.avatarColor,
      message: `${headline} — ${detail}`,
      deltaMoney: moneyDelta
    });

    const affectedPlayers = [player.toPublic(nextRegenAt)];
    if (swappedPlayer) {
      const { nextRegenAt: otherRegen } = syncPlayerEnergy(swappedPlayer, now);
      affectedPlayers.push(swappedPlayer.toPublic(otherRegen));
    }

    const rollEvent = {
      actorId: String(player._id),
      actorName: player.username,
      actorColor: player.avatarColor,
      actorEmoji: player.avatarEmoji,
      dice: [d1, d2],
      steps,
      isDouble,
      fromPos,
      targetPos,
      finalPos: player.position,
      path,
      collided,
      blockerName,
      bonkCount: player.bonkCount,
      bonkBonusTriggered,
      passedStart,
      worldFlipped,
      warped,
      warpTo,
      swappedPlayerId: swappedPlayer ? String(swappedPlayer._id) : null,
      swappedPlayerName: swappedPlayer ? swappedPlayer.username : null,
      moneyDelta,
      energyDelta,
      headline,
      detail
    };

    const payload = {
      rollEvent,
      affectedPlayers,
      world: world.toObject(),
      log: logDoc.toObject()
    };

    io.emit('game:rolled', payload);
    return {
      ok: true,
      player: player.toPublic(nextRegenAt),
      ...payload
    };
  });
}

module.exports = { executeRoll };