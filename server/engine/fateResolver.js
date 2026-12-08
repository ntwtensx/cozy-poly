const Player = require('../models/Player');
const TileState = require('../models/TileState');
const FATE_CARDS = require('../config/fateCards');
const { TILES } = require('../config/boardConfig');

function getPlayerGradient(player) {
  if (!player) return null;
  if (player.avatarGradient) return player.avatarGradient;
  const c1 = player.avatarColor || '#D98A4E';
  const c2 = player.avatarColor2 || c1;
  const angle = typeof player.avatarAngle === 'number' ? player.avatarAngle : 135;
  return `linear-gradient(${angle}deg, ${c1} 0%, ${c2} 100%)`;
}

async function resolveFateTile(player, tileMeta, world) {
  const card = FATE_CARDS[Math.floor(Math.random() * FATE_CARDS.length)];
  const affectedPlayers = [];
  const affectedTiles = [];
  let moneyDelta = 0;
  let energyDelta = 0;
  let warped = false;
  let warpTo = null;
  let swappedPlayer = null;
  let resultSummary = card.description;
  let pills = [];

  switch (card.id) {
    case 'wealth_swap': {
      const others = await Player.find({ _id: { $ne: player._id } });
      if (others.length > 0) {
        const target = others[Math.floor(Math.random() * others.length)];
        const myOld = player.money;
        const theirOld = target.money;
        player.money = theirOld;
        target.money = myOld;
        moneyDelta = theirOld - myOld;
        await target.save();
        affectedPlayers.push(target);
        resultSummary = `สลับกระเป๋าเงินกับ ${target.avatarEmoji} ${target.username}! ยอดเงินของคุณเปลี่ยนจาก ${myOld.toLocaleString()} ฿ เป็น ${theirOld.toLocaleString()} ฿`;
        pills = [`สลับกับ ${target.username}`, `ยอดใหม่ ${theirOld.toLocaleString()} ฿`];
      } else {
        player.money += 1500;
        moneyDelta = 1500;
        resultSummary = 'ยังไม่มีเพื่อนในเมืองให้สลับกระเป๋า เทศบาลจึงมอบโบนัสปลอบใจ +1,500 ฿ แทน!';
        pills = ['+1,500 ฿'];
      }
      break;
    }

    case 'robin_hood_tax': {
      const allOthers = await Player.find({ _id: { $ne: player._id } });
      const pool = [player, ...allOthers];
      const sorted = [...pool].sort((a, b) => b.money - a.money);
      const richest = sorted[0];
      const poorest = sorted[sorted.length - 1];

      if (pool.length >= 2 && richest.money > 0 && String(richest._id) !== String(poorest._id)) {
        const transfer = Math.max(300, Math.floor(richest.money * 0.18));
        richest.money -= transfer;
        poorest.money += transfer;
        if (String(richest._id) === String(player._id)) moneyDelta -= transfer;
        if (String(poorest._id) === String(player._id)) moneyDelta += transfer;
        if (String(richest._id) !== String(player._id)) {
          await richest.save();
          affectedPlayers.push(richest);
        }
        if (String(poorest._id) !== String(player._id)) {
          await poorest.save();
          affectedPlayers.push(poorest);
        }
        resultSummary = `หักภาษีคนรวย ${transfer.toLocaleString()} ฿ จากอันดับ 1 (${richest.username}) ส่งต่อให้ ${poorest.username} ทันที!`;
        pills = [`${richest.username} -${transfer.toLocaleString()}`, `${poorest.username} +${transfer.toLocaleString()}`];
      } else {
        player.money += 1000;
        moneyDelta = 1000;
        resultSummary = 'ยังไม่มีความเหลื่อมล้ำในเมือง รับเงินสนับสนุน +1,000 ฿ แทน!';
        pills = ['+1,000 ฿'];
      }
      break;
    }

    case 'position_swap': {
      const others = await Player.find({ _id: { $ne: player._id } });
      if (others.length > 0) {
        const target = others[Math.floor(Math.random() * others.length)];
        const myPos = player.position;
        const theirPos = target.position;

        player.position = theirPos;
        target.position = myPos;
        await target.save();
        affectedPlayers.push(target);

        if (myPos !== 0) {
          const t1 = await TileState.findOneAndUpdate(
            { tileIndex: myPos },
            { $set: { occupantId: target._id, occupantName: target.username } },
            { new: true }
          );
          if (t1) affectedTiles.push(t1.toObject());
        }
        if (theirPos !== 0) {
          const t2 = await TileState.findOneAndUpdate(
            { tileIndex: theirPos },
            { $set: { occupantId: player._id, occupantName: player.username } },
            { new: true }
          );
          if (t2) affectedTiles.push(t2.toObject());
        }

        warped = true;
        warpTo = theirPos;
        swappedPlayer = target;
        resultSummary = `คุณถูกสลับจุดยืนกับ ${target.avatarEmoji} ${target.username} วาร์ปไปอยู่ที่ช่อง #${theirPos} (${TILES[theirPos].name}) ทันที!`;
        pills = [`วาร์ปไปช่อง #${theirPos}`, `สลับกับ ${target.username}`];
      } else {
        player.rollEnergy += 1;
        energyDelta = 1;
        resultSummary = 'ยังไม่มีคนอื่นบนกระดานให้สลับที่ รับลูกเต๋าฟรี +1 ลูกแทน!';
        pills = ['เต๋า +1 ลูก'];
      }
      break;
    }

    case 'debt_miracle': {
      if (player.money < 0) {
        const cleared = Math.abs(player.money);
        player.money = 0;
        moneyDelta = cleared;
        resultSummary = `ปาฏิหาริย์เกิดจริง! หนี้สินทั้งหมด ${cleared.toLocaleString()} ฿ ถูกล้างกลับเป็น 0 ฿ ทันที!`;
        pills = [`ปลดหนี้ +${cleared.toLocaleString()} ฿`, 'เริ่มต้นใหม่ 0 ฿'];
      } else {
        player.money += 900;
        moneyDelta = 900;
        resultSummary = 'คุณไม่มีหนี้สินติดตัว เทศบาลเลยมอบเงินค่าชาอุ่นๆ ปลอบใจ +900 ฿';
        pills = ['+900 ฿'];
      }
      break;
    }

    case 'cozy_lottery': {
      player.money += 3500;
      moneyDelta = 3500;
      resultSummary = 'โชคเข้าข้างเต็มๆ! ถูกรางวัลสลากเมืองโคซี่รับเงินสดทันที +3,500 ฿';
      pills = ['+3,500 ฿'];
      break;
    }

    case 'free_upgrade': {
      const myProps = await TileState.find({ ownerId: player._id });
      const upgradable = myProps.filter((t) => {
        const meta = TILES[t.tileIndex];
        return meta && meta.maxTier && t.tier < meta.maxTier;
      });
      if (upgradable.length > 0) {
        const picked = upgradable[Math.floor(Math.random() * upgradable.length)];
        picked.tier += 1;
        picked.ownerColor = player.avatarColor;
        picked.ownerColor2 = player.avatarColor2 || player.avatarColor;
        picked.ownerGradient = getPlayerGradient(player);
        await picked.save();
        affectedTiles.push(picked.toObject());
        const meta = TILES[picked.tileIndex];
        resultSummary = `ช่างไม้แวะไปอัปเกรด ${meta.name} (#${picked.tileIndex}) ให้คุณฟรีเป็นขั้น ${picked.tier}!`;
        pills = [`${meta.name}`, `อัปเป็นขั้น ${picked.tier}`];
      } else {
        player.money += 1800;
        moneyDelta = 1800;
        resultSummary = 'ไม่มีอสังหาฯ ที่รออัปเกรด ช่างไม้เลยมอบทุนก่อสร้างให้แทน +1,800 ฿';
        pills = ['+1,800 ฿'];
      }
      break;
    }

    case 'vacant_deed': {
      const houseIndices = TILES.filter((t) => t.type === 'house').map((t) => t.index);
      const vacantHouses = await TileState.find({
        tileIndex: { $in: houseIndices },
        ownerId: null
      });
      if (vacantHouses.length > 0) {
        const picked = vacantHouses[Math.floor(Math.random() * vacantHouses.length)];
        picked.ownerId = player._id;
        picked.ownerName = player.username;
        picked.ownerColor = player.avatarColor;
        picked.ownerColor2 = player.avatarColor2 || player.avatarColor;
        picked.ownerGradient = getPlayerGradient(player);
        picked.ownerEmoji = player.avatarEmoji;
        picked.tier = 1;
        await picked.save();
        affectedTiles.push(picked.toObject());
        const meta = TILES[picked.tileIndex];
        resultSummary = `พบโฉนดลึกลับ! คุณได้รับบ้าน ${meta.name} (#${picked.tileIndex}) ขั้น 1 ฟรีทันที!`;
        pills = [`ได้บ้าน ${meta.name}`, 'ขั้น 1 / 3'];
      } else {
        player.money += 2000;
        moneyDelta = 2000;
        resultSummary = 'บ้านว่างในเมืองถูกจับจองครบแล้ว รับเงินชดเชยแทน +2,000 ฿';
        pills = ['+2,000 ฿'];
      }
      break;
    }

    case 'landmark_storm': {
      const lmIndices = TILES.filter((t) => t.type === 'landmark').map((t) => t.index);
      const landmarks = await TileState.find({
        tileIndex: { $in: lmIndices },
        ownerId: { $ne: null },
        tier: { $gt: 1 }
      });
      if (landmarks.length > 0) {
        for (let i = 0; i < landmarks.length; i += 1) {
          landmarks[i].tier = Math.max(1, landmarks[i].tier - 1);
          await landmarks[i].save();
          affectedTiles.push(landmarks[i].toObject());
        }
        resultSummary = `พายุฤดูร้อนพัดกระหน่ำ! แลนด์มาร์ก ${landmarks.length} แห่งทั่วเมืองถูกลดระดับลง 1 ขั้นพร้อมกัน!`;
        pills = [`กระทบ ${landmarks.length} แลนด์มาร์ก`, 'ลดลง 1 ขั้น'];
      } else {
        world.jackpotPot = (world.jackpotPot || 0) + 1000;
        resultSummary = 'พายุพัดผ่านไปอย่างสงบ ไม่มีแลนด์มาร์กขั้นสูงเสียหาย และเทศบาลเติมกองกลางเพิ่ม +1,000 ฿';
        pills = ['กองกลาง +1,000 ฿'];
      }
      break;
    }

    case 'festival_tax': {
      const fee = player.money > 0 ? Math.max(400, Math.floor(player.money * 0.12)) : 400;
      player.money -= fee;
      world.jackpotPot = (world.jackpotPot || 0) + fee;
      moneyDelta = -fee;
      resultSummary = `คุณร่วมสมทบทุนเทศกาล ${fee.toLocaleString()} ฿ เงินทั้งหมดเข้าสู่กองกลางมุม 3 แล้ว!`;
      pills = [`-${fee.toLocaleString()} ฿`, `กองกลาง +${fee.toLocaleString()} ฿`];
      break;
    }

    case 'sudden_repair': {
      const fee = 1500;
      const toPot = 750;
      player.money -= fee;
      world.jackpotPot = (world.jackpotPot || 0) + toPot;
      moneyDelta = -fee;
      resultSummary = 'เจอค่าซ่อมบำรุงฉุกเฉิน -1,500 ฿ (เข้ากองกลางมุม 3 จำนวน +750 ฿)';
      pills = ['-1,500 ฿', 'กองกลาง +750 ฿'];
      break;
    }

    case 'warm_dividend': {
      const others = await Player.find({ _id: { $ne: player._id } });
      if (others.length > 0) {
        const perPerson = 400;
        const total = perPerson * others.length;
        for (let i = 0; i < others.length; i += 1) {
          others[i].money -= perPerson;
          await others[i].save();
          affectedPlayers.push(others[i]);
        }
        player.money += total;
        moneyDelta = total;
        resultSummary = `พลเมือง ${others.length} คนร่วมใจส่งของขวัญให้คุณคนละ 400 ฿ รวมรับ +${total.toLocaleString()} ฿!`;
        pills = [`+${total.toLocaleString()} ฿`, `จาก ${others.length} คน`];
      } else {
        player.money += 1200;
        moneyDelta = 1200;
        resultSummary = 'เทศบาลมอบของขวัญวันแบ่งปันรอยยิ้มให้คุณ +1,200 ฿!';
        pills = ['+1,200 ฿'];
      }
      break;
    }

    case 'espresso_energy': {
      player.rollEnergy += 3;
      energyDelta = 3;
      resultSummary = 'กาแฟดริปสุดหอมช่วยเติมพลังงานลูกเต๋าให้คุณทันที +3 ลูก!';
      pills = ['ลูกเต๋า +3 ลูก'];
      break;
    }

    case 'legal_shield': {
      player.shields = (player.shields || 0) + 1;
      resultSummary = 'ทนายความประจำบ้านพร้อมดูแลคุณ! ได้รับโล่กันฟ้องศาล +1 ชิ้น';
      pills = ['โล่กันฟ้องศาล +1'];
      break;
    }

    case 'travel_voucher':
    default: {
      player.freeTravelTickets = (player.freeTravelTickets || 0) + 1;
      player.money += 600;
      moneyDelta = 600;
      resultSummary = 'ได้รับตั๋วเที่ยวฟรี +1 ใบ พร้อมค่าขนมระหว่างเดินทาง +600 ฿!';
      pills = ['ตั๋วเที่ยวฟรี +1', '+600 ฿'];
      break;
    }
  }

  return {
    logType: 'fate',
    moneyDelta,
    energyDelta,
    warped,
    warpTo,
    swappedPlayer,
    headline: `การ์ดโชคชะตา: ${card.title}!`,
    detail: resultSummary,
    affectedPlayers,
    affectedTiles,
    eventCard: {
      kind: 'fate',
      badge: `การ์ดโชคชะตา • ${card.badge}`,
      title: card.title,
      subtitle: `จั่วได้ที่ช่อง #${tileMeta.index}`,
      description: resultSummary,
      accent: card.accent,
      soft: card.soft,
      pills
    }
  };
}

module.exports = { resolveFateTile };