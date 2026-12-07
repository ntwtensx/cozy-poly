const Player = require('../models/Player');
const TileState = require('../models/TileState');
const gameRules = require('../config/gameRules');

function getHouseBlockIndices(index) {
  const side = Math.floor(index / 10);
  const posInSide = index % 10;
  if (posInSide >= 2 && posInSide <= 4) {
    return [side * 10 + 2, side * 10 + 3, side * 10 + 4];
  }
  if (posInSide >= 6 && posInSide <= 8) {
    return [side * 10 + 6, side * 10 + 7, side * 10 + 8];
  }
  return [index];
}

function setTileOwner(tileDoc, player, tier) {
  tileDoc.ownerId = player ? player._id : null;
  tileDoc.ownerName = player ? player.username : null;
  tileDoc.ownerColor = player ? player.avatarColor : null;
  tileDoc.ownerEmoji = player ? player.avatarEmoji : null;
  tileDoc.tier = player ? tier : 0;
}

function transferMoneyWithTax(payer, receiver, grossAmount, world) {
  const amount = Math.max(0, Math.round(grossAmount));
  const tax = Math.floor(amount * (gameRules.jackpotTaxPercent / 100));
  const net = amount - tax;
  payer.money -= amount;
  receiver.money += net;
  world.jackpotPot = (world.jackpotPot || 0) + tax;
  return { amount, tax, net };
}

async function resolveLandmarkTile(player, tileMeta, tileDoc, world) {
  const affectedPlayers = [];
  const affectedTiles = [];
  const baseValue = tileMeta.baseValue || 5000;

  // กรณีที่ 1: ยังไม่มีเจ้าของ -> ยึดขั้นที่ 1 ทันที
  if (!tileDoc.ownerId) {
    setTileOwner(tileDoc, player, 1);
    await tileDoc.save();
    affectedTiles.push(tileDoc.toObject());

    return {
      logType: 'property',
      moneyDelta: 0,
      headline: `${player.username} ครอบครองแลนด์มาร์ก ${tileMeta.name}!`,
      detail: 'ได้รับสิทธิ์แลนด์มาร์กขั้นที่ 1 ทันที (ค่าผ่านทาง 15%)',
      affectedPlayers,
      affectedTiles,
      eventCard: {
        kind: 'landmark_claim',
        badge: 'แลนด์มาร์กประจำถิ่น',
        title: `ยึดครอง ${tileMeta.name} สำเร็จ!`,
        subtitle: 'เริ่มต้นที่ขั้น 1 / 5 (ค่าผ่านทาง 15% ของเงินสด)',
        description: 'หากคุณเดินกลับมาตกซ้ำ มีโอกาส 50/50 ว่าจะได้อัปขั้นต่อ หรือเบื่อจนขาย/ยกให้คนอื่น!',
        accent: tileMeta.accent,
        soft: tileMeta.soft,
        pills: ['ขั้น 1 / 5', 'ค่าผ่านทาง 15%']
      }
    };
  }

  // กรณีที่ 2: ตกแลนด์มาร์กของตัวเอง (50% อัปขั้นหรือรับโบนัส / 50% เสียไป)
  if (String(tileDoc.ownerId) === String(player._id)) {
    const isUpgrade = Math.random() < gameRules.landmarkSelfUpgradeChance;

    if (isUpgrade) {
      if (tileDoc.tier < gameRules.landmarkMaxTier) {
        tileDoc.tier += 1;
        await tileDoc.save();
        affectedTiles.push(tileDoc.toObject());
        const nextPercent = tileDoc.tier * gameRules.landmarkTollPercentPerTier;

        return {
          logType: 'property',
          moneyDelta: 0,
          headline: `${player.username} อัปเกรด ${tileMeta.name} เป็นขั้น ${tileDoc.tier}!`,
          detail: `ค่าผ่านทางพุ่งเป็น ${nextPercent}% ของเงินสดผู้มาเยือน`,
          affectedPlayers,
          affectedTiles,
          eventCard: {
            kind: 'landmark_upgrade',
            badge: 'อัปเกรดแลนด์มาร์ก',
            title: `${tileMeta.name} เลื่อนเป็นขั้น ${tileDoc.tier}!`,
            subtitle: `ระดับ ${tileDoc.tier} / ${gameRules.landmarkMaxTier}`,
            description: `แลนด์มาร์กของคุณยิ่งใหญ่ขึ้นอีกขั้น ผู้ที่เดินมาตกจะต้องจ่ายค่าผ่านทางถึง ${nextPercent}%`,
            accent: tileMeta.accent,
            soft: tileMeta.soft,
            pills: [`ขั้น ${tileDoc.tier} / 5`, `ค่าผ่านทาง ${nextPercent}%`]
          }
        };
      }

      // เต็มขั้น 5 แล้ว -> รับโบนัสปันผล
      const bonus = Math.round(baseValue * 0.45);
      player.money += bonus;
      return {
        logType: 'bonus',
        moneyDelta: bonus,
        headline: `${player.username} รับปันผลแลนด์มาร์กขั้นสูงสุด +${bonus.toLocaleString()} ฿!`,
        detail: `${tileMeta.name} (ขั้น 5) ทำกำไรสูงสุดให้เจ้าของ`,
        affectedPlayers,
        affectedTiles,
        eventCard: {
          kind: 'landmark_bonus',
          badge: 'โบนัสแลนด์มาร์กขั้นสูงสุด',
          title: `ปันผลจาก ${tileMeta.name}`,
          subtitle: 'ระดับสูงสุด 5 / 5',
          description: 'แลนด์มาร์กของคุณพัฒนาถึงขีดสุดแล้ว จึงจ่ายเงินปันผลพิเศษเข้ากระเป๋าทันที',
          accent: '#D49A2A',
          soft: '#FEF5D6',
          pills: [`+${bonus.toLocaleString()} ฿`]
        }
      };
    }

    // 50% เสียไป: สุ่มระหว่าง "ไม่อยากได้แล้ว" (ขายทอดตลาด) vs "ไม่อยากได้แล้ว จึงมอบให้" (สุ่มโอนให้คนอื่นทั้งขั้น)
    const otherPlayers = await Player.find({ _id: { $ne: player._id } });
    const giveAway = otherPlayers.length > 0 && Math.random() < 0.5;
    const prevTier = tileDoc.tier;

    if (giveAway) {
      const lucky = otherPlayers[Math.floor(Math.random() * otherPlayers.length)];
      setTileOwner(tileDoc, lucky, prevTier);
      await tileDoc.save();
      affectedTiles.push(tileDoc.toObject());
      affectedPlayers.push(lucky);

      return {
        logType: 'landmark_gift',
        moneyDelta: 0,
        headline: `ไม่อยากได้แล้ว จึงมอบให้! ${player.username} ยก ${tileMeta.name} (ขั้น ${prevTier}) ให้ ${lucky.username}`,
        detail: `${lucky.username} รับกรรมสิทธิ์แลนด์มาร์กต่อทันทีแบบฟรีๆ`,
        affectedPlayers,
        affectedTiles,
        eventCard: {
          kind: 'landmark_gift',
          badge: 'ไม่อยากได้แล้ว จึงมอบให้',
          title: `ส่งมอบ ${tileMeta.name} ให้ ${lucky.username}!`,
          subtitle: `โอนกรรมสิทธิ์ไปทั้งขั้น ${prevTier}`,
          description: `จู่ๆ คุณก็เกิดอาการใจดีแบบสุดขีด เลยยกแลนด์มาร์กขั้น ${prevTier} ให้ ${lucky.avatarEmoji} ${lucky.username} ไปดูแลต่อฟรีๆ!`,
          accent: '#7E6BC4',
          soft: '#EFEAFD',
          pills: [`ผู้รับโชค: ${lucky.username}`, `โอนทั้งขั้น ${prevTier}`]
        }
      };
    }

    // "ไม่อยากได้แล้ว" ขายทอดตลาดรับเงินสด แลนด์มาร์กกลับเป็นพื้นที่ว่าง
    const sellPrice = Math.round(baseValue * (0.4 + prevTier * 0.16));
    player.money += sellPrice;
    setTileOwner(tileDoc, null, 0);
    await tileDoc.save();
    affectedTiles.push(tileDoc.toObject());

    return {
      logType: 'landmark_sell',
      moneyDelta: sellPrice,
      headline: `ไม่อยากได้แล้ว! ${player.username} ขาย ${tileMeta.name} คืนตลาดรับ +${sellPrice.toLocaleString()} ฿`,
      detail: 'แลนด์มาร์กกลับเป็นพื้นที่ว่างไร้เจ้าของอีกครั้ง',
      affectedPlayers,
      affectedTiles,
      eventCard: {
        kind: 'landmark_sell',
        badge: 'ไม่อยากได้แล้ว',
        title: `ขายทอดตลาด ${tileMeta.name}`,
        subtitle: `เดิมขั้น ${prevTier} → พื้นที่ว่าง`,
        description: `คุณตัดสินใจขายแลนด์มาร์กคืนสู่ตลาด รับเงินสดเข้ากระเป๋า ${sellPrice.toLocaleString()} ฿ และปล่อยพื้นที่ให้คนอื่นมาแย่งชิงใหม่`,
        accent: '#D98A4E',
        soft: '#FDECD8',
        pills: [`+${sellPrice.toLocaleString()} ฿`, 'กลับเป็นพื้นที่ว่าง']
      }
    };
  }

  // กรณีที่ 3: ตกแลนด์มาร์กของคนอื่น (50% เสียค่าผ่านทาง / 50% ฟ้องศาล 3 แบบ)
  const owner = await Player.findById(tileDoc.ownerId);
  if (!owner) {
    // เจ้าของหายจากระบบ -> ยึดใหม่เป็นขั้น 1
    setTileOwner(tileDoc, player, 1);
    await tileDoc.save();
    affectedTiles.push(tileDoc.toObject());
    return {
      logType: 'property',
      moneyDelta: 0,
      headline: `${player.username} เข้าครอบครอง ${tileMeta.name} (ขั้น 1)`,
      detail: 'เจ้าของเดิมไม่อยู่ในระบบแล้ว',
      affectedPlayers,
      affectedTiles,
      eventCard: null
    };
  }

  const tier = Math.max(1, tileDoc.tier || 1);
  const tollPercent = tier * gameRules.landmarkTollPercentPerTier;
  const isVisitorInDebt = player.money <= 0;
  const rawToll = isVisitorInDebt
    ? gameRules.minDebtTollFee * tier
    : Math.max(gameRules.minDebtTollFee, Math.floor(player.money * (tollPercent / 100)));

  const payToll = Math.random() < gameRules.landmarkPayTollChance;

  if (payToll) {
    const { amount, tax, net } = transferMoneyWithTax(player, owner, rawToll, world);
    await owner.save();
    affectedPlayers.push(owner);

    return {
      logType: 'toll',
      moneyDelta: -amount,
      headline: `${player.username} จ่ายค่าผ่านทาง ${tileMeta.name} ให้ ${owner.username} -${amount.toLocaleString()} ฿`,
      detail: isVisitorInDebt
        ? `สถานะลูกหนี้คิดเรตขั้นต่ำ (${tier} ขั้น) • หักเข้ากองกลาง +${tax.toLocaleString()} ฿`
        : `หัก ${tollPercent}% (ขั้น ${tier}) • เจ้าของรับ +${net.toLocaleString()} ฿ • กองกลาง +${tax.toLocaleString()} ฿`,
      affectedPlayers,
      affectedTiles,
      eventCard: {
        kind: 'landmark_toll',
        badge: 'ค่าผ่านทางแลนด์มาร์ก',
        title: `จ่ายค่าผ่านทางที่ ${tileMeta.name}`,
        subtitle: `เจ้าของ: ${owner.avatarEmoji} ${owner.username} (ขั้น ${tier})`,
        description: isVisitorInDebt
          ? `คุณกำลังติดหนี้อยู่ ระบบจึงคิดค่าผ่านทางขั้นต่ำแทนเปอร์เซ็นต์ เพื่อเปิดทางให้ฟื้นตัวได้`
          : `แลนด์มาร์กขั้น ${tier} เรียกเก็บค่าผ่านทาง ${tollPercent}% ของเงินสดที่มี (หัก 10% เข้ากองกลางมุม 3)`,
        accent: '#C95B49',
        soft: '#FCE8E4',
        pills: [`-${amount.toLocaleString()} ฿`, `กองกลาง +${tax.toLocaleString()} ฿`]
      }
    };
  }

  // 50% เกิดคดีฟ้องศาล! เช็กโล่กันศาลของเจ้าของก่อน
  if ((owner.shields || 0) > 0) {
    owner.shields -= 1;
    await owner.save();
    affectedPlayers.push(owner);

    return {
      logType: 'court_blocked',
      moneyDelta: 0,
      headline: `ยกฟ้อง! โล่กันศาลของ ${owner.username} ปกป้อง ${tileMeta.name} ไว้ได้`,
      detail: `${player.username} ยื่นฟ้องแต่ถูกทนายความสกัดไว้ได้ ต่างฝ่ายต่างแยกย้ายไม่เสียเงิน`,
      affectedPlayers,
      affectedTiles,
      eventCard: {
        kind: 'court_shield',
        badge: 'ศาลยุติธรรมเมืองโคซี่',
        title: 'ยกฟ้อง! เจ้าของมีโล่กันศาล',
        subtitle: `${owner.avatarEmoji} ${owner.username} ใช้โล่ป้องกันสำเร็จ`,
        description: `คุณยื่นฟ้องศาลเรื่อง ${tileMeta.name} แต่ทนายความของเจ้าของเข้ามาสกัดไว้ได้ทัน! คุณไม่ต้องจ่ายค่าผ่านทางและต่างฝ่ายต่างแยกย้าย`,
        accent: '#2A9D8F',
        soft: '#DCF5F0',
        pills: ['ไม่เสียค่าผ่านทาง', 'เจ้าของเสียโล่ 1 ชิ้น']
      }
    };
  }

  // สุ่มคำพิพากษา 1 ใน 3 แบบ
  const courtRoll = Math.floor(Math.random() * 3);

  if (courtRoll === 0) {
    // แบบ 1: ฟ้องศาลให้ถูกพ้นสภาพผู้ถือครอง
    setTileOwner(tileDoc, null, 0);
    await tileDoc.save();
    affectedTiles.push(tileDoc.toObject());
    affectedPlayers.push(owner);

    return {
      logType: 'court_revoke',
      moneyDelta: 0,
      headline: `ศาลสั่งเพิกถอนสิทธิ์! ${owner.username} เสีย ${tileMeta.name} กลับเป็นพื้นที่ว่าง`,
      detail: `${player.username} ฟ้องชนะคดี! ไม่ต้องเสียค่าผ่านทางและเจ้าของเดิมพ้นสภาพทันที`,
      affectedPlayers,
      affectedTiles,
      eventCard: {
        kind: 'court_revoke',
        badge: 'คำพิพากษาศาล • พ้นสภาพผู้ถือครอง',
        title: `เพิกถอนสิทธิ์ ${tileMeta.name}!`,
        subtitle: `โจทก์: ${player.username} ชนะคดี ${owner.username}`,
        description: `ศาลมีคำสั่งให้ ${owner.avatarEmoji} ${owner.username} พ้นสภาพผู้ถือครองทันที! แลนด์มาร์กถูกยึดคืนกลับเป็นพื้นที่ว่าง และคุณไม่ต้องจ่ายค่าผ่านทาง`,
        accent: '#7E6BC4',
        soft: '#EFEAFD',
        pills: ['พ้นสภาพผู้ถือครอง', 'กลับเป็นพื้นที่ว่าง']
      }
    };
  }

  if (courtRoll === 1) {
    // แบบ 2: ฟ้องศาลยึดสภาพผู้ถือครอง (บังคับโอนสิทธิ์ทันทีทั้งขั้น!)
    setTileOwner(tileDoc, player, tier);
    await tileDoc.save();
    affectedTiles.push(tileDoc.toObject());
    affectedPlayers.push(owner);

    return {
      logType: 'court_seize',
      moneyDelta: 0,
      headline: `ศาลสั่งยึดครอง! ${player.username} บังคับโอน ${tileMeta.name} (ขั้น ${tier}) จาก ${owner.username}`,
      detail: 'กรรมสิทธิ์แลนด์มาร์กถูกโอนให้ผู้ฟ้องทันทีพร้อมระดับขั้นเดิม!',
      affectedPlayers,
      affectedTiles,
      eventCard: {
        kind: 'court_seize',
        badge: 'คำพิพากษาศาล • ยึดสภาพผู้ถือครอง',
        title: `บังคับโอน ${tileMeta.name} เป็นของคุณ!`,
        subtitle: `ยึดมาทั้งขั้น ${tier} / ${gameRules.landmarkMaxTier}`,
        description: `ศาลสั่งบังคับโอนกรรมสิทธิ์จาก ${owner.avatarEmoji} ${owner.username} ให้คุณทันที! คุณกลายเป็นเจ้าของแลนด์มาร์กขั้น ${tier} โดยไม่ต้องเสียเงินสักบาท`,
        accent: '#D49A2A',
        soft: '#FEF5D6',
        pills: [`ยึดครองขั้น ${tier}`, `อดีตเจ้าของ: ${owner.username}`]
      }
    };
  }

  // แบบ 3: ฟ้องศาลเรียกค่าเสียหาย (เจ้าของต้องจ่ายก้อนนั้นให้เราแทน!)
  const { amount, tax, net } = transferMoneyWithTax(owner, player, rawToll, world);
  await owner.save();
  affectedPlayers.push(owner);

  return {
    logType: 'court_damages',
    moneyDelta: net,
    headline: `พลิกคดีเรียกค่าเสียหาย! ${owner.username} ต้องจ่ายให้ ${player.username} +${net.toLocaleString()} ฿`,
    detail: `แทนที่จะเสียค่าผ่านทาง ${player.username} กลับฟ้องชนะรับเงินก้อนนี้ซะเอง!`,
    affectedPlayers,
    affectedTiles,
    eventCard: {
      kind: 'court_damages',
      badge: 'คำพิพากษาศาล • เรียกค่าเสียหาย',
      title: `ฟ้องชนะรับค่าเสียหาย +${net.toLocaleString()} ฿!`,
      subtitle: `${owner.avatarEmoji} ${owner.username} เป็นฝ่ายจ่ายแทน`,
      description: `พลิกล็อกสุดๆ! แทนที่คุณจะต้องจ่ายค่าผ่านทาง ศาลกลับสั่งให้ ${owner.username} จ่ายเงินชดเชย ${amount.toLocaleString()} ฿ ให้คุณแทน (หักเข้ากองกลาง ${tax.toLocaleString()} ฿)`,
      accent: '#2A9D8F',
      soft: '#DCF5F0',
      pills: [`รับสุทธิ +${net.toLocaleString()} ฿`, `กองกลาง +${tax.toLocaleString()} ฿`]
    }
  };
}

async function resolveHouseTile(player, tileMeta, tileDoc, world) {
  const affectedPlayers = [];
  const affectedTiles = [];
  const baseValue = tileMeta.baseValue || 1500;

  // กรณีที่ 1: บ้านว่าง -> รับบ้านขั้น 1 ทันที
  if (!tileDoc.ownerId) {
    setTileOwner(tileDoc, player, 1);
    await tileDoc.save();
    affectedTiles.push(tileDoc.toObject());

    return {
      logType: 'property',
      moneyDelta: 0,
      headline: `${player.username} รับบ้านใหม่ ${tileMeta.name} (ขั้น 1)`,
      detail: `เป็นเจ้าของในโซน ${tileMeta.zoneName} ทันที`,
      affectedPlayers,
      affectedTiles,
      eventCard: {
        kind: 'house_claim',
        badge: `โซนบ้าน • ${tileMeta.zoneName}`,
        title: `รับบ้าน ${tileMeta.name} ฟรี!`,
        subtitle: 'เริ่มต้นที่ขั้น 1 / 3',
        description: 'สะสมบ้านให้ครบ 3 หลังติดกันในบล็อกเดียวกัน เพื่อรับโบนัสค่าเช่าคูณ 1.5x!',
        accent: tileMeta.accent,
        soft: tileMeta.soft,
        pills: ['ขั้น 1 / 3', `โซน ${tileMeta.zoneName}`]
      }
    };
  }

  // กรณีที่ 2: ตกบ้านตัวเอง (70% อัปขั้น/รีโนเวท vs 30% เบื่อบ้าน)
  if (String(tileDoc.ownerId) === String(player._id)) {
    const isUpgrade = Math.random() < gameRules.houseSelfUpgradeChance;
    if (isUpgrade) {
      if (tileDoc.tier < gameRules.houseMaxTier) {
        tileDoc.tier += 1;
        await tileDoc.save();
        affectedTiles.push(tileDoc.toObject());
        return {
          logType: 'property',
          moneyDelta: 0,
          headline: `${player.username} ต่อเติมบ้าน ${tileMeta.name} เป็นขั้น ${tileDoc.tier}!`,
          detail: `ค่าเช่าเพิ่มขึ้นตามระดับขั้น (${tileDoc.tier}/${gameRules.houseMaxTier})`,
          affectedPlayers,
          affectedTiles,
          eventCard: {
            kind: 'house_upgrade',
            badge: 'ต่อเติมบ้านพัก',
            title: `${tileMeta.name} อัปเป็นขั้น ${tileDoc.tier}!`,
            subtitle: `ระดับ ${tileDoc.tier} / ${gameRules.houseMaxTier}`,
            description: 'บ้านของคุณอบอุ่นและน่าอยู่ขึ้นกว่าเดิม ค่าเช่าพื้นฐานเพิ่มสูงขึ้นทันที',
            accent: tileMeta.accent,
            soft: tileMeta.soft,
            pills: [`ขั้น ${tileDoc.tier} / 3`]
          }
        };
      }

      // เต็มขั้น 3 -> รีโนเวทรับค่าเช่าพิเศษ
      const bonus = Math.round(baseValue * 0.35);
      player.money += bonus;
      return {
        logType: 'bonus',
        moneyDelta: bonus,
        headline: `${player.username} เปิดบ้าน ${tileMeta.name} (ขั้น 3) จัดเวิร์กชอปรับ +${bonus.toLocaleString()} ฿`,
        detail: 'บ้านระดับสูงสุดสร้างรายได้เสริมให้เจ้าของ',
        affectedPlayers,
        affectedTiles,
        eventCard: {
          kind: 'house_bonus',
          badge: 'รายได้เสริมบ้านขั้น 3',
          title: `เปิดบ้าน ${tileMeta.name} รับแขก`,
          subtitle: 'ระดับสูงสุด 3 / 3',
          description: `บ้านสุดโคซี่ขั้นสูงสุดของคุณมีคนแวะมาอุดหนุน รับรายได้พิเศษเข้ากระเป๋า +${bonus.toLocaleString()} ฿`,
          accent: '#5A9A6E',
          soft: '#E1F4E7',
          pills: [`+${bonus.toLocaleString()} ฿`]
        }
      };
    }

    // 30% เบื่อบ้าน -> 50% ขายคืนตลาด 80% ของมูลค่า / 50% ปล่อยร้างลด 1 ขั้น
    const prevTier = tileDoc.tier;
    if (Math.random() < 0.5 || prevTier <= 1) {
      const sellPrice = Math.round(baseValue * 0.8 * (0.6 + prevTier * 0.25));
      player.money += sellPrice;
      setTileOwner(tileDoc, null, 0);
      await tileDoc.save();
      affectedTiles.push(tileDoc.toObject());
      return {
        logType: 'property',
        moneyDelta: sellPrice,
        headline: `เบื่อบ้านแล้ว! ${player.username} ขาย ${tileMeta.name} คืนตลาดรับ +${sellPrice.toLocaleString()} ฿`,
        detail: 'บ้านกลับเป็นพื้นที่ว่างรอเจ้าของใหม่',
        affectedPlayers,
        affectedTiles,
        eventCard: {
          kind: 'house_sell',
          badge: 'อีเวนต์เบื่อบ้าน',
          title: `ขายบ้าน ${tileMeta.name} คืนตลาด`,
          subtitle: `เดิมขั้น ${prevTier} → บ้านว่าง`,
          description: `คุณอยากเปลี่ยนบรรยากาศเลยขายบ้านหลังนี้คืนตลาด รับเงินสดเข้ากระเป๋า +${sellPrice.toLocaleString()} ฿`,
          accent: '#D98A4E',
          soft: '#FDECD8',
          pills: [`+${sellPrice.toLocaleString()} ฿`, 'กลับเป็นบ้านว่าง']
        }
      };
    }

    tileDoc.tier -= 1;
    await tileDoc.save();
    affectedTiles.push(tileDoc.toObject());
    return {
      logType: 'property',
      moneyDelta: 0,
      headline: `ลืมดูแลสวน! ${tileMeta.name} ของ ${player.username} ลดลงเหลือขั้น ${tileDoc.tier}`,
      detail: 'บ้านทรุดโทรมลง 1 ขั้น',
      affectedPlayers,
      affectedTiles,
      eventCard: {
        kind: 'house_decay',
        badge: 'อีเวนต์เบื่อบ้าน',
        title: `${tileMeta.name} ลดเหลือขั้น ${tileDoc.tier}`,
        subtitle: `ลดจากขั้น ${prevTier} → ขั้น ${tileDoc.tier}`,
        description: 'ช่วงนี้ไม่ค่อยได้แวะมาดูแล บ้านเลยเก่าลงไป 1 ขั้น แต่ยังเป็นกรรมสิทธิ์ของคุณอยู่',
        accent: '#B55D4C',
        soft: '#FDE8E2',
        pills: [`เหลือขั้น ${tileDoc.tier} / 3`]
      }
    };
  }

  // กรณีที่ 3: ตกบ้านคนอื่น (75% จ่ายค่าเช่า / 25% ดีลชุมชน)
  const owner = await Player.findById(tileDoc.ownerId);
  if (!owner) {
    setTileOwner(tileDoc, player, 1);
    await tileDoc.save();
    affectedTiles.push(tileDoc.toObject());
    return {
      logType: 'property',
      moneyDelta: 0,
      headline: `${player.username} รับบ้าน ${tileMeta.name} (ขั้น 1)`,
      detail: 'เจ้าของเดิมไม่อยู่ในระบบแล้ว',
      affectedPlayers,
      affectedTiles,
      eventCard: null
    };
  }

  const tier = Math.max(1, tileDoc.tier || 1);
  const blockIndices = getHouseBlockIndices(tileMeta.index);
  const blockTiles = await TileState.find({ tileIndex: { $in: blockIndices } }).lean();
  const hasBlockBonus =
    blockTiles.length === 3 &&
    blockTiles.every((t) => t.ownerId && String(t.ownerId) === String(owner._id));

  const baseRent = Math.round(
    baseValue * gameRules.houseRentRatePerTier * tier * (hasBlockBonus ? gameRules.houseBlockBonusMultiplier : 1)
  );
  const finalRent = player.money <= 0 ? Math.min(baseRent, gameRules.minDebtTollFee) : baseRent;

  const payRent = Math.random() < gameRules.housePayRentChance;
  if (payRent) {
    const { amount, tax, net } = transferMoneyWithTax(player, owner, finalRent, world);
    await owner.save();
    affectedPlayers.push(owner);

    return {
      logType: 'toll',
      moneyDelta: -amount,
      headline: `${player.username} จ่ายค่าเช่า ${tileMeta.name} ให้ ${owner.username} -${amount.toLocaleString()} ฿`,
      detail: `${hasBlockBonus ? 'ติดโบนัสครบเซ็ต 3 หลัง x1.5! • ' : ''}เจ้าของรับ +${net.toLocaleString()} ฿ • กองกลาง +${tax.toLocaleString()} ฿`,
      affectedPlayers,
      affectedTiles,
      eventCard: {
        kind: 'house_rent',
        badge: hasBlockBonus ? 'ค่าเช่าบ้าน • โบนัสครบเซ็ต 1.5x' : 'ค่าเช่าบ้านพัก',
        title: `แวะพักที่ ${tileMeta.name}`,
        subtitle: `เจ้าของ: ${owner.avatarEmoji} ${owner.username} (ขั้น ${tier})`,
        description: hasBlockBonus
          ? `${owner.username} ครองบ้านครบทั้ง 3 หลังในบล็อกนี้! ค่าเช่าจึงคูณ 1.5 เท่า`
          : `จ่ายค่าเช่าบ้านขั้น ${tier} ให้เจ้าของ (หัก 10% สมทบเข้าเงินกองกลางมุม 3)`,
        accent: '#C95B49',
        soft: '#FCE8E4',
        pills: [`-${amount.toLocaleString()} ฿`, `กองกลาง +${tax.toLocaleString()} ฿`]
      }
    };
  }

  // 25% ดีลชุมชน (3 รูปแบบ)
  const dealRoll = Math.floor(Math.random() * 3);
  if (dealRoll === 0) {
    // นอนฟรี
    return {
      logType: 'bonus',
      moneyDelta: 0,
      headline: `ดีลชุมชน! ${owner.username} เลี้ยงกาแฟให้ ${player.username} พักฟรีที่ ${tileMeta.name}`,
      detail: 'ต่อรองสำเร็จ ไม่ต้องจ่ายค่าเช่าในรอบนี้',
      affectedPlayers,
      affectedTiles,
      eventCard: {
        kind: 'house_free',
        badge: 'ดีลชุมชน • พักฟรี',
        title: `เจ้าของใจดีให้พักฟรี!`,
        subtitle: `${tileMeta.name} ของ ${owner.username}`,
        description: `คุณชวน ${owner.avatarEmoji} ${owner.username} คุยถูกคอจนเจ้าของยกเว้นค่าเช่าให้ฟรีๆ ในรอบนี้`,
        accent: '#2A9D8F',
        soft: '#DCF5F0',
        pills: ['ยกเว้นค่าเช่า 0 ฿']
      }
    };
  }

  if (dealRoll === 1) {
    // เพื่อนบ้านร้องเรียน ลด 1 ขั้น (ถ้าขั้น 1 กลายเป็นว่าง)
    if (tileDoc.tier > 1) {
      tileDoc.tier -= 1;
    } else {
      setTileOwner(tileDoc, null, 0);
    }
    await tileDoc.save();
    affectedTiles.push(tileDoc.toObject());
    affectedPlayers.push(owner);

    return {
      logType: 'property',
      moneyDelta: 0,
      headline: `ดีลชุมชน! ${tileMeta.name} โดนเพื่อนบ้านร้องเรียนลดระดับ (${tileDoc.tier === 0 ? 'พ้นสภาพว่าง' : `เหลือขั้น ${tileDoc.tier}`})`,
      detail: `${player.username} ไม่ต้องจ่ายค่าเช่าในรอบนี้`,
      affectedPlayers,
      affectedTiles,
      eventCard: {
        kind: 'house_complain',
        badge: 'ดีลชุมชน • เพื่อนบ้านร้องเรียน',
        title: tileDoc.tier === 0 ? `${tileMeta.name} ถูกปิดกิจการ!` : `${tileMeta.name} ถูกลดเหลือขั้น ${tileDoc.tier}`,
        subtitle: `อดีตระดับขั้น ${tier}`,
        description: 'เทศบาลเข้าตรวจสอบตามคำร้องเรียนของชุมชน คุณจึงไม่ต้องจ่ายค่าเช่าและบ้านถูกลดระดับลง 1 ขั้น',
        accent: '#7E6BC4',
        soft: '#EFEAFD',
        pills: ['ไม่ต้องจ่ายค่าเช่า', tileDoc.tier === 0 ? 'กลายเป็นบ้านว่าง' : `เหลือขั้น ${tileDoc.tier}`]
      }
    };
  }

  // แบบ 3: ขอซื้อกิจการบังคับโอน (จ่ายครึ่งราคาฐาน ยึดมาทั้งขั้น!)
  const buyoutCost = Math.round(baseValue * 0.5);
  const { amount, tax, net } = transferMoneyWithTax(player, owner, buyoutCost, world);
  await owner.save();
  setTileOwner(tileDoc, player, tier);
  await tileDoc.save();
  affectedTiles.push(tileDoc.toObject());
  affectedPlayers.push(owner);

  return {
    logType: 'property',
    moneyDelta: -amount,
    headline: `ดีลซื้อกิจการ! ${player.username} ขอซื้อ ${tileMeta.name} (ขั้น ${tier}) ต่อจาก ${owner.username} ในราคา ${amount.toLocaleString()} ฿`,
    detail: `บังคับโอนกรรมสิทธิ์สำเร็จ! เจ้าของเดิมรับ +${net.toLocaleString()} ฿`,
    affectedPlayers,
    affectedTiles,
    eventCard: {
      kind: 'house_buyout',
      badge: 'ดีลชุมชน • ซื้อกิจการต่อ',
      title: `ยึดครอง ${tileMeta.name} (ขั้น ${tier}) สำเร็จ!`,
      subtitle: `ซื้อต่อจาก ${owner.avatarEmoji} ${owner.username}`,
      description: `คุณยื่นข้อเสนอซื้อกิจการราคาพิเศษ ${amount.toLocaleString()} ฿ และได้ครอบครองบ้านขั้น ${tier} นี้ทันที!`,
      accent: '#D49A2A',
      soft: '#FEF5D6',
      pills: [`-${amount.toLocaleString()} ฿`, `ได้บ้านขั้น ${tier}`]
    }
  };
}

async function resolvePropertyTile(player, tileMeta, tileDoc, world) {
  if (tileMeta.type === 'landmark') {
    return resolveLandmarkTile(player, tileMeta, tileDoc, world);
  }
  if (tileMeta.type === 'house') {
    return resolveHouseTile(player, tileMeta, tileDoc, world);
  }
  return null;
}

module.exports = { resolvePropertyTile };