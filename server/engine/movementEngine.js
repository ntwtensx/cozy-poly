const Player = require('../models/Player');
const TileState = require('../models/TileState');
const WorldState = require('../models/WorldState');
const ActivityLog = require('../models/ActivityLog');
const gameRules = require('../config/gameRules');
const { TILES } = require('../config/boardConfig');
const { syncPlayerEnergy } = require('./energySystem');
const { resolvePropertyTile } = require('./tileResolver');
const { resolveBoardItemOnLanding } = require('./events/boardDropEngine');
const { resolveMegaBoardChaos, resolveHouseComboTwist } = require('./events/blackHoleEngine');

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

    const path = [];
    for (let s = 1; s <= steps; s += 1) {
      path.push((fromPos + s) % 40);
    }

    const world = await WorldState.findOneAndUpdate(
      { key: 'main_world' },
      { $setOnInsert: { key: 'main_world', isFlipped: false, globalLapCount: 0, jackpotPot: 5000, blackHoleVault: [] } },
      { upsert: true, new: true }
    );

    const targetTileMeta = TILES[targetPos];
    let collided = false;
    let blockerName = null;
    let bonkBonusTriggered = false;
    let worldFlipped = false;
    let warped = false;
    let warpTo = null;
    let slippedTo = null;
    let swappedPlayer = null;
    let summonedPlayers = [];
    let vfx = null;
    let moneyDelta = 0;
    let logType = 'roll';
    let headline = `${player.username} ทอยได้ ${d1} + ${d2} (${steps} ช่อง)`;
    let detail = `เดินมาถึงช่อง #${targetPos} ${targetTileMeta.name}`;
    let eventCard = null;

    const extraPlayers = [];
    const affectedTileMap = new Map();
    const trackTile = (doc) => {
      if (!doc) return;
      const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
      affectedTileMap.set(obj.tileIndex, obj);
    };

    let targetTileDoc = await TileState.findOne({ tileIndex: targetPos });
    if (!targetTileDoc) {
      targetTileDoc = await TileState.create({ tileIndex: targetPos });
    }

    if (targetPos !== 0 && targetTileDoc.occupantId && String(targetTileDoc.occupantId) !== String(player._id)) {
      const blocker = await Player.findById(targetTileDoc.occupantId);
      if (blocker && blocker.position === targetPos) {
        collided = true;
        blockerName = blocker.username;
      } else {
        targetTileDoc.occupantId = null;
        targetTileDoc.occupantName = null;
        await targetTileDoc.save();
        trackTile(targetTileDoc);
      }
    }

    if (collided) {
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
      if (fromPos !== 0) {
        const oldTile = await TileState.findOneAndUpdate(
          { tileIndex: fromPos, occupantId: player._id },
          { $set: { occupantId: null, occupantName: null } },
          { new: true }
        );
        trackTile(oldTile);
      }

      player.position = targetPos;
      if (targetPos !== 0) {
        targetTileDoc.occupantId = player._id;
        targetTileDoc.occupantName = player.username;
        await targetTileDoc.save();
        trackTile(targetTileDoc);
      }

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

      // เช็กกับดัก/ไอเทมที่ปักอยู่บนพื้นช่อง 3D ก่อน!
      let itemComboSection = null;
      let stopTileEvent = false;
      const dropRes = await resolveBoardItemOnLanding(player, targetTileDoc, world);
      if (dropRes) {
        moneyDelta += dropRes.moneyDelta || 0;
        if (dropRes.affectedPlayers?.length) extraPlayers.push(...dropRes.affectedPlayers);
        if (dropRes.affectedTiles?.length) dropRes.affectedTiles.forEach(trackTile);

        if (dropRes.stopTileEvent) {
          // เช่น เหยียบเปลือกกล้วยลื่นถอยหลัง 4 ช่อง -> จบด้วยอีเวนต์ลื่นทันที
          stopTileEvent = true;
          slippedTo = dropRes.slippedTo;
          logType = dropRes.logType;
          headline = dropRes.headline;
          detail = dropRes.detail;
          eventCard = dropRes.eventCard;
        } else {
          // เช่น เก็บกระเป๋าหล่น / ขุดคุกกี้ / โดนแมวส้มตะปบ -> แนบเป็น ComboSection กับอีเวนต์ช่อง
          itemComboSection = dropRes.comboSection;
          headline = dropRes.headline;
          detail = dropRes.detail;
        }
      }

      if (!stopTileEvent) {
        if (targetPos === 10 && !world.isFlipped) {
          player.money += gameRules.islandBonusMoney;
          player.rollEnergy += gameRules.islandBonusEnergy;
          moneyDelta += gameRules.islandBonusMoney;
          energyDelta += gameRules.islandBonusEnergy;
          logType = 'bonus';
          detail = `พักร้อนเกาะชายหาดสวรรค์! รับ +${gameRules.islandBonusMoney.toLocaleString()} ฿ และเต๋า +${gameRules.islandBonusEnergy}`;
          eventCard = {
            kind: 'corner_bonus',
            badge: 'มุม 2 • เกาะชายหาดสวรรค์',
            title: 'พักร้อนรับลมทะเล!',
            subtitle: 'โบนัสประจำเกาะ',
            description: `ผ่อนคลายริมหาด รับเงินพักร้อน +${gameRules.islandBonusMoney.toLocaleString()} ฿ และพลังงานเต๋าเพิ่ม +${gameRules.islandBonusEnergy} ลูก`,
            accent: '#2A9D8F',
            soft: '#D8F5F0',
            pills: [`+${gameRules.islandBonusMoney.toLocaleString()} ฿`, `เต๋า +${gameRules.islandBonusEnergy}`]
          };
        } else if (targetPos === 30 && world.isFlipped) {
          logType = 'bonus';
          if (player.money < 0) {
            const relief = Math.ceil(Math.abs(player.money) * (gameRules.forestDebtReliefPercent / 100));
            player.money += relief;
            moneyDelta += relief;
            detail = `ป่าแห่งความร่มเย็นเยียวยาหนี้ ลดหนี้ลง ${relief.toLocaleString()} ฿!`;
            eventCard = {
              kind: 'corner_bonus',
              badge: 'มุม 4 • ป่าแห่งความร่มเย็น',
              title: 'ป่าเยียวยาภาระหนี้!',
              subtitle: `ลดหนี้ลง ${gameRules.forestDebtReliefPercent}%`,
              description: `ความสงบของป่าช่วยคลี่คลายหนี้สินให้คุณ ลดยอดหนี้ลงทันที ${relief.toLocaleString()} ฿`,
              accent: '#3E8E63',
              soft: '#DCF5E6',
              pills: [`ลดหนี้ +${relief.toLocaleString()} ฿`]
            };
          } else {
            player.shields += 1;
            detail = 'ป่าแห่งความร่มเย็นมอบโล่กันฟ้องศาล +1 ชิ้น!';
            eventCard = {
              kind: 'corner_bonus',
              badge: 'มุม 4 • ป่าแห่งความร่มเย็น',
              title: 'ได้รับโล่คุ้มครองแห่งป่า!',
              subtitle: 'โล่กันฟ้องศาล +1 ชิ้น',
              description: 'คุณได้รับโล่คุ้มครอง เอาไว้ป้องกันเมื่อมีคนยื่นฟ้องศาลยึดแลนด์มาร์กของคุณ',
              accent: '#3E8E63',
              soft: '#DCF5E6',
              pills: ['โล่กันฟ้องศาล +1']
            };
          }
        } else if (targetPos === 20) {
          const pot = world.jackpotPot || 0;
          player.money += pot;
          moneyDelta += pot;
          player.freeTravelTickets += 1;
          world.jackpotPot = gameRules.jackpotBasePot;
          logType = 'bonus';
          headline = `${player.username} กวาดเงินกองกลาง ${pot.toLocaleString()} ฿!`;
          detail = 'รับเงินกองกลางมุม 3 พร้อมตั๋วเที่ยวฟรี +1 ใบ';
          eventCard = {
            kind: 'corner_jackpot',
            badge: 'มุม 3 • เงินฟรีมีท่องเที่ยว',
            title: `กวาดกองกลาง ${pot.toLocaleString()} ฿!`,
            subtitle: 'พร้อมตั๋วเที่ยวฟรี +1 ใบ',
            description: `รับเงินกองกลางสะสมทั้งหมดเข้ากระเป๋าทันที และเทศบาลตั้งกองกลางใหม่ที่ ${gameRules.jackpotBasePot.toLocaleString()} ฿`,
            accent: '#D49A2A',
            soft: '#FEF5D6',
            pills: [`+${pot.toLocaleString()} ฿`, 'ตั๋วเที่ยวฟรี +1']
          };
        } else if ((targetPos === 10 && world.isFlipped) || (targetPos === 30 && !world.isFlipped)) {
          warped = true;
          warpTo = targetPos === 10 ? 30 : 10;
          logType = 'warp';
          const warpReason = targetPos === 10 ? 'หลงป่าถูกวาร์ปไปมุม 4!' : 'พลัดเรือไปติดเกาะถูกวาร์ปไปมุม 2!';

          const destTile = await TileState.findOne({ tileIndex: warpTo });
          if (destTile && destTile.occupantId && String(destTile.occupantId) !== String(player._id)) {
            const other = await Player.findById(destTile.occupantId);
            if (other && other.position === warpTo) {
              other.position = targetPos;
              await other.save();
              swappedPlayer = other;
              extraPlayers.push(other);

              targetTileDoc.occupantId = other._id;
              targetTileDoc.occupantName = other.username;
              await targetTileDoc.save();
              trackTile(targetTileDoc);
            } else {
              targetTileDoc.occupantId = null;
              targetTileDoc.occupantName = null;
              await targetTileDoc.save();
              trackTile(targetTileDoc);
            }
          } else {
            targetTileDoc.occupantId = null;
            targetTileDoc.occupantName = null;
            await targetTileDoc.save();
            trackTile(targetTileDoc);
          }

          player.position = warpTo;
          const updatedDest = await TileState.findOneAndUpdate(
            { tileIndex: warpTo },
            { $set: { occupantId: player._id, occupantName: player.username } },
            { new: true }
          );
          trackTile(updatedDest);

          headline = `${player.username} ${warpReason}`;
          detail = swappedPlayer
            ? `วาร์ปไปชน ${swappedPlayer.username} จึงสลับตำแหน่งกันทันที!`
            : `ถูกส่งตัวไปยังช่อง #${warpTo} ทันที`;
        } else if (targetTileMeta.type === 'house' || targetTileMeta.type === 'landmark') {
          const propRes = await resolvePropertyTile(player, targetTileMeta, targetTileDoc, world);
          if (propRes) {
            logType = worldFlipped ? 'world_flip' : propRes.logType;
            moneyDelta += propRes.moneyDelta || 0;
            headline = propRes.headline;
            detail = passedStart
              ? `ผ่านจุดเริ่มต้น +${gameRules.passStartBonus.toLocaleString()} ฿ • ${propRes.detail}`
              : propRes.detail;
            eventCard = propRes.eventCard;
            if (propRes.affectedPlayers?.length) extraPlayers.push(...propRes.affectedPlayers);
            if (propRes.affectedTiles?.length) propRes.affectedTiles.forEach(trackTile);
          }

          // ถ้าเป็นช่องบ้าน และยังไม่ได้ติด Combo จากกับดักพื้น -> สุ่มอีเวนต์ป่วนพ่วง (ยึดข้างบ้าน / วางเปลือกกล้วย / แมวส้ม / หลุมดำจิ๋ว / กระเป๋าหล่น)
          if (targetTileMeta.type === 'house' && !itemComboSection) {
            const twist = await resolveHouseComboTwist(player, targetTileMeta, world);
            if (twist) {
              moneyDelta += twist.moneyDelta || 0;
              if (twist.affectedTiles?.length) twist.affectedTiles.forEach(trackTile);
              if (twist.vfx) vfx = twist.vfx;
              itemComboSection = twist.comboSection;
              detail = `${detail} • ${twist.comboSection.title}`;
            }
          }
        } else if (targetTileMeta.type === 'fate') {
          // ช่องการ์ด 8 ช่อง -> MEGA BOARD CHAOS (หลุมดำ 5 แบบ, ป่วนบ้าน 6 แบบ, วางกับดัก/กระเป๋าหล่น)
          const chaosRes = await resolveMegaBoardChaos(player, targetTileMeta, world);
          if (chaosRes) {
            logType = chaosRes.logType || 'fate';
            moneyDelta += chaosRes.moneyDelta || 0;
            energyDelta += chaosRes.energyDelta || 0;
            headline = chaosRes.headline;
            detail = chaosRes.detail;
            eventCard = chaosRes.eventCard;
            if (chaosRes.vfx) vfx = chaosRes.vfx;
            if (chaosRes.summonedPlayers?.length) summonedPlayers = chaosRes.summonedPlayers;
            if (chaosRes.affectedPlayers?.length) extraPlayers.push(...chaosRes.affectedPlayers);
            if (chaosRes.affectedTiles?.length) chaosRes.affectedTiles.forEach(trackTile);
          }
        }

        // ผสานกล่อง Combo (จากกับดักพื้น หรือ อีเวนต์พ่วงช่องบ้าน) เข้าไปในการ์ดเดียวจบ!
        if (itemComboSection) {
          if (eventCard) {
            eventCard = { ...eventCard, comboSection: itemComboSection };
          } else {
            eventCard = {
              kind: 'drop_item',
              badge: itemComboSection.badge,
              title: itemComboSection.title,
              subtitle: `ช่อง #${targetPos} • ${targetTileMeta.name}`,
              description: itemComboSection.description,
              accent: itemComboSection.accent,
              soft: itemComboSection.soft
            };
          }
        }
      }
    }

    if (isDouble && !collided) {
      detail = `ทอยเบิ้ล ${d1}-${d2} คืนเต๋าฟรี +1! • ${detail}`;
    }

    await Promise.all([player.save(), world.save()]);

    const playerMap = new Map();
    const { nextRegenAt } = syncPlayerEnergy(player, now);
    playerMap.set(String(player._id), player.toPublic(nextRegenAt));

    extraPlayers.forEach((ep) => {
      if (!ep) return;
      const id = String(ep._id);
      if (!playerMap.has(id)) {
        const { nextRegenAt: epRegen } = syncPlayerEnergy(ep, now);
        playerMap.set(id, ep.toPublic(epRegen));
      }
    });

    const affectedPlayers = Array.from(playerMap.values());
    const affectedTiles = Array.from(affectedTileMap.values());

    const logDoc = await ActivityLog.create({
      type: logType,
      actorId: player._id,
      actorName: player.username,
      actorColor: player.avatarColor,
      message: `${headline} — ${detail}`,
      deltaMoney: moneyDelta
    });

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
      slippedTo,
      swappedPlayerId: swappedPlayer ? String(swappedPlayer._id) : null,
      swappedPlayerName: swappedPlayer ? swappedPlayer.username : null,
      summonedPlayers,
      vfx,
      moneyDelta,
      energyDelta,
      headline,
      detail,
      eventCard
    };

    const payload = {
      rollEvent,
      affectedPlayers,
      affectedTiles,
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