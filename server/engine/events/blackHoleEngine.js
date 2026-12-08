const Player = require('../../models/Player');
const TileState = require('../../models/TileState');
const gameRules = require('../../config/gameRules');
const { TILES } = require('../../config/boardConfig');
const { placeBoardItemOnTile } = require('./boardDropEngine');

const HOUSE_INDICES = TILES.filter((t) => t.type === 'house').map((t) => t.index);

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

function getPlayerGradient(player) {
  if (!player) return null;
  if (player.avatarGradient) return player.avatarGradient;
  const c1 = player.avatarColor || '#D98A4E';
  const c2 = player.avatarColor2 || c1;
  const angle = typeof player.avatarAngle === 'number' ? player.avatarAngle : 135;
  return `linear-gradient(${angle}deg, ${c1} 0%, ${c2} 100%)`;
}

function applyTileOwner(tileDoc, player, tier) {
  tileDoc.ownerId = player ? player._id : null;
  tileDoc.ownerName = player ? player.username : null;
  tileDoc.ownerColor = player ? player.avatarColor : null;
  tileDoc.ownerColor2 = player ? (player.avatarColor2 || player.avatarColor) : null;
  tileDoc.ownerGradient = player ? getPlayerGradient(player) : null;
  tileDoc.ownerEmoji = player ? player.avatarEmoji : null;
  tileDoc.tier = player ? Math.max(1, tier) : 0;
}

// ==========================================
// MEGA BOARD CHAOS: สำหรับช่องการ์ดโชคชะตา 8 ช่อง
// รวมตระกูลหลุมดำ 5 แบบ + ป่วนบ้าน 6 แบบ + วางกับดัก/กระเป๋าหล่น 4 แบบ + ปาฏิหาริย์คัดพิเศษ
// ==========================================
async function resolveMegaBoardChaos(player, tileMeta, world) {
  const otherPlayers = await Player.find({ _id: { $ne: player._id } });
  const allHouses = await TileState.find({ tileIndex: { $in: HOUSE_INDICES } });
  const enemyHouses = allHouses.filter((t) => t.ownerId && String(t.ownerId) !== String(player._id));
  const myHouses = allHouses.filter((t) => t.ownerId && String(t.ownerId) === String(player._id));
  const ownedHouses = allHouses.filter((t) => Boolean(t.ownerId));
  const vaultCount = Array.isArray(world.blackHoleVault) ? world.blackHoleVault.length : 0;

  // สร้างพูลสุ่มแบบถ่วงน้ำหนัก (เน้นหลุมดำ ยึดบ้าน 4 หลัง กับดัก 3D และป่วนกระดาน!)
  const pool = [
    'BH_HIJACK_4',
    'BH_HIJACK_4',
    'BH_VOID_DEMOLISH',
    'BH_FUSION',
    'BH_WHITE_HOLE',
    ...(vaultCount > 0 ? ['BH_WHITE_HOLE', 'BH_WHITE_HOLE'] : []),
    ...(ownedHouses.length >= 2 ? ['BH_WORMHOLE_SHUFFLE'] : []),
    'PM_FOUR_SIDES',
    'PM_DOMINO_RAID',
    'PM_TIER_INVERSION',
    ...(enemyHouses.length >= 2 && otherPlayers.length >= 1 ? ['PM_ROBIN_DEEDS', 'PM_EMPIRE_SWAP'] : []),
    ...(otherPlayers.length >= 1 ? ['PM_TOLL_SUMMON', 'DROP_BANANA', 'DROP_CAT_TRAP'] : ['DROP_BANANA']),
    'DROP_LOST_WALLET',
    'DROP_COOKIE_TIN',
    'MIRACLE_POLARITY_OR_PHOENIX',
    'MIRACLE_ESPRESSO_SHIELD'
  ];

  const chosen = pickRandom(pool);
  const affectedPlayers = [];
  const affectedTiles = [];

  // 🕳️ BH_01: หลุมดำดูดบ้านสุ่มยึด 4 หลัง!
  if (chosen === 'BH_HIJACK_4') {
    const maxSteal = gameRules.blackHoleMaxSteal || 4;
    const vacantHouses = allHouses.filter((t) => !t.ownerId);
    const targets = [
      ...shuffle(enemyHouses).slice(0, maxSteal),
      ...shuffle(vacantHouses)
    ].slice(0, maxSteal);

    const names = [];
    for (let i = 0; i < targets.length; i += 1) {
      const t = targets[i];
      const nextTier = t.ownerId ? Math.max(1, (t.tier || 1) - 1) : 1;
      applyTileOwner(t, player, nextTier);
      await t.save();
      affectedTiles.push(t.toObject());
      names.push(`#${t.tileIndex}`);
    }

    return {
      logType: 'black_hole',
      moneyDelta: 0,
      energyDelta: 0,
      vfx: { type: 'black_hole', tileIndices: targets.map((t) => t.tileIndex) },
      affectedPlayers,
      affectedTiles,
      headline: `หลุมดำเปิดกลางเมือง! ${player.username} ดูดยึดบ้านรวดเดียว ${targets.length} หลัง!`,
      detail: `บ้าน ${names.join(', ')} ถูกดูดเปลี่ยนเฉดสีเป็นของ ${player.username} ทันที!`,
      eventCard: {
        kind: 'black_hole',
        badge: 'หลุมดำดูดบ้าน • BH_01',
        title: `หลุมดำดูดยึดบ้าน ${targets.length} หลังรวด!`,
        subtitle: `พิกัด ${names.join(' • ')}`,
        description: `หลุมดำขนาดมหึมาเปิดขึ้นกลางช่องเว้ากระดาน ดูดโฉนดบ้าน ${targets.length} หลังแล้วคายกลับลงมาเป็นเฉดสีของคุณทั้งหมดทันที!`,
        accent: '#6D4AFF',
        soft: '#EFEAFF',
        steps: [
          ['🕳️', 'หลุมดำเปิด!', 'แรงโน้มถ่วงสั่นทั้งกระดาน', 'divide'],
          ['🏠', `ดูด ${targets.length} หลัง!`, 'เปลี่ยนสีเจ้าของทันที', 'miracle'],
          ['👑', 'ยึดครองสำเร็จ!', names.join(' '), 'miracle']
        ],
        pills: [`ยึดบ้าน ${targets.length} หลัง`, ...names]
      }
    };
  }

  // 🕳️ BH_02: หลุมดำกลืนเมือง (ดูดบ้านเข้า Vault + โอน 40% ขึ้นกองกลางมุม 3)
  if (chosen === 'BH_VOID_DEMOLISH') {
    const targets = shuffle(ownedHouses.length > 0 ? ownedHouses : allHouses).slice(0, 3);
    let potGain = 0;
    const names = [];
    if (!Array.isArray(world.blackHoleVault)) world.blackHoleVault = [];

    for (let i = 0; i < targets.length; i += 1) {
      const t = targets[i];
      const meta = TILES[t.tileIndex];
      const prevTier = Math.max(1, t.tier || 1);
      const prevOwner = t.ownerName || 'ว่าง';
      if (t.ownerId) {
        potGain += Math.round((meta.baseValue || 1500) * 0.4 * prevTier);
        if (world.blackHoleVault.length < (gameRules.blackHoleVaultCap || 6)) {
          world.blackHoleVault.push({
            tileIndex: t.tileIndex,
            tier: prevTier,
            prevOwnerName: prevOwner
          });
        }
        applyTileOwner(t, null, 0);
        await t.save();
        affectedTiles.push(t.toObject());
        names.push(`#${t.tileIndex}`);
      }
    }

    const survivorBonus = 800;
    player.money += survivorBonus;
    world.jackpotPot = (world.jackpotPot || 0) + potGain;

    return {
      logType: 'black_hole',
      moneyDelta: survivorBonus,
      energyDelta: 0,
      vfx: { type: 'black_hole', tileIndices: affectedTiles.map((t) => t.tileIndex) },
      affectedPlayers,
      affectedTiles,
      headline: `หลุมดำกลืนเมือง! บ้าน ${names.length} หลังหายวับเข้ามิติมืด (กองกลาง +${potGain.toLocaleString()} ฿)`,
      detail: `สะสมในหลุมดำแล้ว ${world.blackHoleVault.length} หลัง รอคนเปิดเจอหลุมขาวมาระเบิดยึด!`,
      eventCard: {
        kind: 'black_hole',
        badge: 'หลุมดำกลืนเมือง • BH_02',
        title: names.length > 0 ? `หลุมดำกลืนบ้าน ${names.length} หลังหายวับ!` : 'หลุมดำดูดฝุ่นอวกาศ!',
        subtitle: `หลุมดำเก็บสะสมไว้แล้ว ${world.blackHoleVault.length} หลัง`,
        description:
          names.length > 0
            ? `บ้าน ${names.join(', ')} ถูกดูดกลับเป็นพื้นที่ว่างและเก็บเข้าคลังหลุมดำรอคนเปิดเจอหลุมขาว! มูลค่า 40% (+${potGain.toLocaleString()} ฿) ไหลขึ้นกองกลางมุม 3 และคุณได้ค่าหลบภัย +${survivorBonus} ฿`
            : `ยังไม่มีบ้านให้ดูด หลุมดำเลยพ่นค่าตกใจให้คุณ +${survivorBonus} ฿`,
        accent: '#5B3CC4',
        soft: '#ECE6FF',
        steps: [
          ['🕳️', 'มิติมืดดูดกลืน!', names.length > 0 ? `หายไป ${names.length} หลัง` : 'ไม่มีบ้านโดนดูด', 'divide'],
          ['💰', `กองกลาง +${potGain.toLocaleString()}`, 'วิ่งขึ้นป้ายมุม 3', 'win'],
          ['✨', `เก็บเข้าคลัง ${world.blackHoleVault.length}`, 'รอหลุมขาวปะทุคาย!', 'miracle']
        ],
        pills: [`+${survivorBonus} ฿`, `คลังหลุมดำ ${world.blackHoleVault.length} หลัง`]
      }
    };
  }

  // 🌀 BH_03: รูหนอนสลับเจ้าของ 4 หลัง
  if (chosen === 'BH_WORMHOLE_SHUFFLE' && ownedHouses.length >= 2) {
    const picked = shuffle(ownedHouses).slice(0, Math.min(4, ownedHouses.length));
    const originalOwners = picked.map((t) => ({
      ownerId: t.ownerId,
      ownerName: t.ownerName,
      ownerColor: t.ownerColor,
      ownerColor2: t.ownerColor2,
      ownerGradient: t.ownerGradient,
      ownerEmoji: t.ownerEmoji
    }));
    // หมุนวนเจ้าของไป 1 ตำแหน่ง (รับประกันว่าเปลี่ยนมือจริง)
    for (let i = 0; i < picked.length; i += 1) {
      const nextOwner = originalOwners[(i + 1) % originalOwners.length];
      picked[i].ownerId = nextOwner.ownerId;
      picked[i].ownerName = nextOwner.ownerName;
      picked[i].ownerColor = nextOwner.ownerColor;
      picked[i].ownerColor2 = nextOwner.ownerColor2;
      picked[i].ownerGradient = nextOwner.ownerGradient;
      picked[i].ownerEmoji = nextOwner.ownerEmoji;
      await picked[i].save();
      affectedTiles.push(picked[i].toObject());
    }

    const indices = picked.map((t) => t.tileIndex);
    return {
      logType: 'black_hole',
      moneyDelta: 0,
      energyDelta: 0,
      vfx: { type: 'black_hole', tileIndices: indices },
      affectedPlayers,
      affectedTiles,
      headline: `รูหนอนปั่นโฉนด! บ้าน ${picked.length} หลังสลับเจ้าของมั่วทั้งเมือง!`,
      detail: `ช่อง ${indices.map((i) => `#${i}`).join(', ')} โดนหลุมดำสลับสีเจ้าของใหม่หมด`,
      eventCard: {
        kind: 'black_hole',
        badge: 'รูหนอนสลับเจ้าของ • BH_03',
        title: `ปั่นโฉนดสลับเจ้าของ ${picked.length} หลัง!`,
        subtitle: indices.map((i) => `#${i}`).join(' ⇄ '),
        description: 'รูหนอนกลางกระดานดูดโฉนดบ้านทั้ง 4 หลังเข้าไปเขย่าแล้วคายออกมาสลับเจ้าของใหม่แบบไม่ทันตั้งตัว!',
        accent: '#7C3AED',
        soft: '#F0E8FF',
        steps: [
          ['🌀', 'เปิดรูหนอน!', `ดึงบ้าน ${picked.length} หลัง`, 'tax'],
          ['🔀', 'เขย่าโฉนดมั่ว!', 'เปลี่ยนสีเจ้าของใหม่', 'miracle'],
          ['🏘️', 'คายลงกระดาน!', indices.map((i) => `#${i}`).join(' '), 'win']
        ],
        pills: [`สลับเจ้าของ ${picked.length} หลัง`]
      }
    };
  }

  // ⚛️ BH_04: หลุมดำบีบอัดยุบรวมร่าง (ยุบบ้านเรา 2 หลัง -> อัปบ้านอีกหลัง +2 ขั้น)
  if (chosen === 'BH_FUSION') {
    const upgradable = myHouses.filter((t) => (t.tier || 1) < gameRules.houseMaxTier);
    if (myHouses.length >= 3 && upgradable.length >= 1) {
      const target = upgradable[0];
      const sacrifices = myHouses.filter((t) => t.tileIndex !== target.tileIndex).slice(0, 2);

      for (let i = 0; i < sacrifices.length; i += 1) {
        applyTileOwner(sacrifices[i], null, 0);
        await sacrifices[i].save();
        affectedTiles.push(sacrifices[i].toObject());
      }
      target.tier = Math.min(gameRules.houseMaxTier, (target.tier || 1) + 2);
      await target.save();
      affectedTiles.push(target.toObject());

      const targetMeta = TILES[target.tileIndex];
      return {
        logType: 'black_hole',
        moneyDelta: 0,
        energyDelta: 0,
        vfx: { type: 'black_hole', tileIndices: [target.tileIndex, ...sacrifices.map((s) => s.tileIndex)] },
        affectedPlayers,
        affectedTiles,
        headline: `หลุมดำยุบรวมร่าง! ${player.username} บีบอัดบ้าน 2 หลังอัป ${targetMeta.name} เป็นขั้น ${target.tier}!`,
        detail: `ยุบช่อง #${sacrifices[0].tileIndex}, #${sacrifices[1].tileIndex} เพื่อสร้างวิลล่าขั้น ${target.tier}`,
        eventCard: {
          kind: 'black_hole',
          badge: 'หลุมดำรวมร่าง • BH_04',
          title: `ยุบรวมร่างสร้าง ${targetMeta.name} ขั้น ${target.tier}!`,
          subtitle: `รวมพลังจากช่อง #${sacrifices[0].tileIndex} และ #${sacrifices[1].tileIndex}`,
          description: `หลุมดำดูดบ้านเล็กของคุณ 2 หลังมาบีบอัดเป็นพลังงาน อัปเกรด ${targetMeta.name} พุ่งขึ้นเป็นขั้น ${target.tier} ทันที!`,
          accent: '#6D4AFF',
          soft: '#EFEAFF',
          steps: [
            ['⚛️', 'ดูดบ้าน 2 หลัง', `#${sacrifices[0].tileIndex} + #${sacrifices[1].tileIndex}`, 'tax'],
            ['💥', 'บีบอัดพลังงาน!', 'รวมเป็นตึกเดียว', 'miracle'],
            ['🏰', `ขั้น ${target.tier} ทันที!`, targetMeta.name, 'miracle']
          ],
          pills: [`${targetMeta.name} ขั้น ${target.tier}`]
        }
      };
    }

    // ถ้าบ้านยังไม่ถึง 3 หลัง หลุมดำเสกบ้านว่างให้ 1 หลังฟรีแทน
    const vacant = allHouses.filter((t) => !t.ownerId);
    const gift = vacant.length > 0 ? pickRandom(vacant) : null;
    if (gift) {
      applyTileOwner(gift, player, 2);
      await gift.save();
      affectedTiles.push(gift.toObject());
      return {
        logType: 'black_hole',
        moneyDelta: 0,
        energyDelta: 0,
        vfx: { type: 'white_hole', tileIndices: [gift.tileIndex] },
        affectedPlayers,
        affectedTiles,
        headline: `หลุมดำใจดี! เสกบ้าน ${TILES[gift.tileIndex].name} (ขั้น 2) ให้ ${player.username} ฟรี!`,
        detail: 'ยังไม่มีบ้านให้ยุบรวมร่าง หลุมดำเลยแถมทาวน์เฮาส์ขั้น 2 ให้แทน',
        eventCard: {
          kind: 'white_hole',
          badge: 'หลุมดำสร้างบ้าน • BH_04',
          title: `เสกบ้านขั้น 2 ที่ช่อง #${gift.tileIndex}!`,
          subtitle: TILES[gift.tileIndex].name,
          description: 'หลุมดำสแกนแล้วพบว่าคุณยังมีบ้านไม่พอรวมร่าง เลยพ่นทาวน์เฮาส์ขั้น 2 ให้คุณครองฟรีๆ 1 หลัง!',
          accent: '#2A9D8F',
          soft: '#DCF5F0',
          steps: [
            ['🕳️', 'สแกนบ้านของคุณ', 'บ้านยังไม่ถึง 3 หลัง', 'zero'],
            ['✨', 'สลับโหมดสร้าง!', 'เสกทาวน์เฮาส์ฟรี', 'miracle'],
            ['🏠', `ได้ขั้น 2!`, TILES[gift.tileIndex].name, 'win']
          ],
          pills: [`ได้บ้าน #${gift.tileIndex} ขั้น 2`]
        }
      };
    }
  }

  // 🌟 BH_05: หลุมขาวปะทุคายบ้าน! (คายบ้านที่เคยถูกหลุมดำกลืนทั้งหมดเป็นของเรา!)
  if (chosen === 'BH_WHITE_HOLE') {
    const vault = Array.isArray(world.blackHoleVault) ? [...world.blackHoleVault] : [];
    const spawned = [];

    if (vault.length > 0) {
      const toRelease = vault.splice(0, 4);
      world.blackHoleVault = vault;
      for (let i = 0; i < toRelease.length; i += 1) {
        const entry = toRelease[i];
        const t = await TileState.findOne({ tileIndex: entry.tileIndex });
        if (t) {
          applyTileOwner(t, player, Math.min(gameRules.houseMaxTier, entry.tier || 1));
          await t.save();
          affectedTiles.push(t.toObject());
          spawned.push(`#${t.tileIndex}`);
        }
      }
      return {
        logType: 'black_hole',
        moneyDelta: 0,
        energyDelta: 0,
        vfx: { type: 'white_hole', tileIndices: affectedTiles.map((t) => t.tileIndex) },
        affectedPlayers,
        affectedTiles,
        headline: `หลุมขาวปะทุ! คายบ้าน ${spawned.length} หลังออกจากมิติมืดเป็นของ ${player.username}!`,
        detail: `ยึดบ้าน ${spawned.join(', ')} พร้อมขั้นเดิมจากคลังหลุมดำทันที!`,
        eventCard: {
          kind: 'white_hole',
          badge: 'หลุมขาวปะทุ • BH_05',
          title: `หลุมขาวคายบ้าน ${spawned.length} หลังให้คุณ!`,
          subtitle: `พิกัด ${spawned.join(' • ')}`,
          description: `แสงสีทองระเบิดกลางกระดาน! บ้าน ${spawned.length} หลังที่เคยถูกหลุมดำกลืนไปก่อนหน้านี้พุ่งกลับมาสร้างเป็นเฉดสีของคุณทันที!`,
          accent: '#D49A2A',
          soft: '#FEF5D6',
          steps: [
            ['🌟', 'หลุมขาวระเบิด!', 'เปิดคลังมิติมืด', 'miracle'],
            ['🏘️', `คายบ้าน ${spawned.length} หลัง`, 'คงระดับขั้นเดิมไว้!', 'miracle'],
            ['👑', 'เป็นของคุณหมด!', spawned.join(' '), 'win']
          ],
          pills: [`ได้บ้านฟรี ${spawned.length} หลัง`, ...spawned]
        }
      };
    }

    // คลังหลุมดำว่าง -> เสกบ้านว่าง 2 หลัง + ลูกเต๋าฟรี +2
    const vacant = shuffle(allHouses.filter((t) => !t.ownerId)).slice(0, 2);
    for (let i = 0; i < vacant.length; i += 1) {
      applyTileOwner(vacant[i], player, 1);
      await vacant[i].save();
      affectedTiles.push(vacant[i].toObject());
      spawned.push(`#${vacant[i].tileIndex}`);
    }
    player.rollEnergy += 2;

    return {
      logType: 'black_hole',
      moneyDelta: 0,
      energyDelta: 2,
      vfx: { type: 'white_hole', tileIndices: affectedTiles.map((t) => t.tileIndex) },
      affectedPlayers,
      affectedTiles,
      headline: `หลุมขาวปะทุ! เสกบ้านใหม่ ${spawned.length} หลัง + ลูกเต๋าฟรี +2 ให้ ${player.username}!`,
      detail: spawned.length > 0 ? `ครอบครองช่อง ${spawned.join(', ')} ทันที` : 'รับพลังงานลูกเต๋าเพิ่ม +2 ลูก',
      eventCard: {
        kind: 'white_hole',
        badge: 'หลุมขาวปะทุ • BH_05',
        title: `หลุมขาวเสกบ้าน ${spawned.length} หลัง + เต๋า +2!`,
        subtitle: 'พลังแห่งแสงสีทองกลางกระดาน',
        description: `หลุมขาวเปิดออกกลางช่องเว้า มอบบ้านใหม่ให้คุณ ${spawned.length} หลัง พร้อมเติมพลังงานลูกเต๋าอีก +2 ลูก!`,
        accent: '#D49A2A',
        soft: '#FEF5D6',
        steps: [
          ['🌟', 'หลุมขาวเปิด!', 'แสงสีทองพุ่งขึ้นฟ้า', 'miracle'],
          ['🏠', `เสกบ้าน ${spawned.length} หลัง`, spawned.join(' ') || 'เต็มเมืองแล้ว', 'win'],
          ['🎲', 'เต๋า +2 ลูก!', 'ลุยเดินต่อได้เลย', 'miracle']
        ],
        pills: [`ได้บ้าน ${spawned.length} หลัง`, 'ลูกเต๋า +2']
      }
    };
  }

  // 🧭 PM_01: ยึดบ้าน 4 ทิศรอบเมือง (ด้านละ 1 หลัง = 4 หลัง!)
  if (chosen === 'PM_FOUR_SIDES') {
    const picked = [];
    for (let side = 0; side < 4; side += 1) {
      const sideHouses = allHouses.filter(
        (t) => Math.floor(t.tileIndex / 10) === side && String(t.ownerId || '') !== String(player._id)
      );
      if (sideHouses.length > 0) {
        const t = pickRandom(sideHouses);
        applyTileOwner(t, player, t.ownerId ? Math.max(1, (t.tier || 1) - 1) : 1);
        await t.save();
        affectedTiles.push(t.toObject());
        picked.push(t.tileIndex);
      }
    }

    return {
      logType: 'property',
      moneyDelta: 0,
      energyDelta: 0,
      vfx: { type: 'white_hole', tileIndices: picked },
      affectedPlayers,
      affectedTiles,
      headline: `ปักธง 4 ทิศ! ${player.username} ยึดบ้านครบ 4 โซนรอบเมือง (${picked.length} หลัง)!`,
      detail: `ช่อง ${picked.map((i) => `#${i}`).join(', ')} เปลี่ยนเป็นเฉดสีของ ${player.username} ทันที`,
      eventCard: {
        kind: 'property_mayhem',
        badge: 'ยึดบ้าน 4 ทิศรอบเมือง • PM_01',
        title: `ปักธงยึดบ้านครบ 4 ด้าน (${picked.length} หลัง)!`,
        subtitle: picked.map((i) => `#${i}`).join(' • '),
        description: 'คุณส่งกองคาราวานปักธงยึดหัวหาดครบทั้ง 4 โซนรอบเมืองในตาเดียว! เห็นเฉดสีของคุณกระจายครบทั้ง 4 ฝั่งกระดานทันที',
        accent: '#2A9D8F',
        soft: '#DCF5F0',
        steps: [
          ['🧭', 'บุก 4 ทิศพร้อมกัน', 'Cafe • Pier • Garden • Loft', 'miracle'],
          ['🚩', `ยึด ${picked.length} หลัง!`, 'เปลี่ยนสีตึกทั้ง 4 ด้าน', 'miracle'],
          ['👑', 'แผ่ขยายอาณาจักร!', picked.map((i) => `#${i}`).join(' '), 'win']
        ],
        pills: [`ยึดบ้าน ${picked.length} ทิศ`]
      }
    };
  }

  // 🁢 PM_02: โดมิโนติดเชื้อลามบ้าน (สูงสุด 4 หลังติดกัน!)
  if (chosen === 'PM_DOMINO_RAID') {
    const startIdx = HOUSE_INDICES.find((idx) => idx > tileMeta.index) || HOUSE_INDICES[0];
    const startPos = HOUSE_INDICES.indexOf(startIdx);
    const chained = [];

    for (let step = 0; step < 4; step += 1) {
      if (step > 0 && Math.random() > 0.68) break;
      const idx = HOUSE_INDICES[(startPos + step) % HOUSE_INDICES.length];
      const doc = allHouses.find((h) => h.tileIndex === idx);
      if (doc) {
        const nextTier =
          String(doc.ownerId || '') === String(player._id)
            ? Math.min(gameRules.houseMaxTier, (doc.tier || 1) + 1)
            : 1;
        applyTileOwner(doc, player, nextTier);
        await doc.save();
        affectedTiles.push(doc.toObject());
        chained.push(idx);
      }
    }

    return {
      logType: 'property',
      moneyDelta: 0,
      energyDelta: 0,
      vfx: { type: 'white_hole', tileIndices: chained },
      affectedPlayers,
      affectedTiles,
      headline: `โดมิโนยึดบ้าน! เฉดสีของ ${player.username} ลามติดกัน ${chained.length} หลังรวด!`,
      detail: `ลามต่อเนื่องช่อง ${chained.map((i) => `#${i}`).join(' ➔ ')}`,
      eventCard: {
        kind: 'property_mayhem',
        badge: 'โดมิโนติดเชื้อลามบ้าน • PM_02',
        title: `สีของคุณลามยึดบ้านติดกัน ${chained.length} หลัง!`,
        subtitle: chained.map((i) => `#${i}`).join(' ➔ '),
        description: `คลื่นสีประจำตัวของคุณวิ่งลามเป็นโดมิโนไปตามบล็อกบ้าน ${chained.length} หลังติดกัน ลุ้นครบเซ็ต 3 หลังคูณค่าเช่า ×1.5!`,
        accent: '#D98A4E',
        soft: '#FDECD8',
        steps: [
          ['🎨', 'คลื่นสีระบาด!', `เริ่มที่ช่อง #${chained[0]}`, 'miracle'],
          ['⚡', `ลาม ${chained.length} หลัง!`, 'เปลี่ยนสีติดกันเป็นแถบ', 'miracle'],
          ['🏠', 'ครองบล็อก!', chained.map((i) => `#${i}`).join(' '), 'win']
        ],
        pills: [`ลามยึด ${chained.length} หลังติดกัน`]
      }
    };
  }

  // 🏴‍☠️ PM_03: ปฏิวัติยึดบ้านสุลต่านแจกเมือง
  if (chosen === 'PM_ROBIN_DEEDS' && enemyHouses.length >= 2 && otherPlayers.length >= 1) {
    const countByOwner = new Map();
    enemyHouses.forEach((h) => {
      const id = String(h.ownerId);
      if (!countByOwner.has(id)) countByOwner.set(id, []);
      countByOwner.get(id).push(h);
    });
    const sortedLandlords = [...countByOwner.entries()].sort((a, b) => b[1].length - a[1].length);
    const [topId, topList] = sortedLandlords[0];
    const landlord = otherPlayers.find((p) => String(p._id) === topId);
    const toSeize = shuffle(topList).slice(0, Math.min(3, topList.length));

    const poorPeers = [...otherPlayers]
      .filter((p) => String(p._id) !== topId)
      .sort((a, b) => a.money - b.money)
      .slice(0, 2);
    const recipients = [player, ...poorPeers];

    const summaryList = [];
    for (let i = 0; i < toSeize.length; i += 1) {
      const recipient = recipients[i % recipients.length];
      applyTileOwner(toSeize[i], recipient, Math.max(1, toSeize[i].tier || 1));
      await toSeize[i].save();
      affectedTiles.push(toSeize[i].toObject());
      summaryList.push(`#${toSeize[i].tileIndex}→${recipient.username}`);
    }

    const landlordName = landlord?.username || 'เจ้าพ่อที่ดิน';
    return {
      logType: 'property',
      moneyDelta: 0,
      energyDelta: 0,
      vfx: { type: 'black_hole', tileIndices: toSeize.map((t) => t.tileIndex) },
      affectedPlayers,
      affectedTiles,
      headline: `ปฏิวัติที่ดิน! ยึดบ้าน ${toSeize.length} หลังของ ${landlordName} แจกให้ ${player.username} และท้ายตาราง!`,
      detail: summaryList.join(' • '),
      eventCard: {
        kind: 'property_mayhem',
        badge: 'ปฏิวัติยึดบ้านสุลต่าน • PM_03',
        title: `แบ่งบ้าน ${toSeize.length} หลังของ ${landlordName}!`,
        subtitle: summaryList.join(' • '),
        description: `เจ้าพ่ออสังหาฯ อย่าง ${landlordName} ครองบ้านเยอะเกินไป! ชาวเมืองเลยปฏิวัติยึดบ้าน ${toSeize.length} หลังมาแจกจ่ายให้คุณและเพื่อนท้ายตารางทันที!`,
        accent: '#C95B49',
        soft: '#FCE8E4',
        steps: [
          ['🚩', 'ปฏิวัติที่ดิน!', `เล็งเจ้าพ่อ ${landlordName}`, 'divide'],
          ['🏠', `ยึด ${toSeize.length} หลัง!`, 'แจกคนละหลังฟรีๆ', 'miracle'],
          ['🤝', 'แบ่งความรวย!', summaryList.join(' '), 'win']
        ],
        pills: [`ยึดจาก ${landlordName}`, `แบ่ง ${toSeize.length} หลัง`]
      }
    };
  }

  // 🔄 PM_04: สลับอาณาจักรบ้านทั้งหมดกับเพื่อน 1 คน!
  if (chosen === 'PM_EMPIRE_SWAP' && otherPlayers.length >= 1) {
    const withHouses = otherPlayers.filter((p) =>
      allHouses.some((h) => h.ownerId && String(h.ownerId) === String(p._id))
    );
    const target = pickRandom(withHouses.length > 0 ? withHouses : otherPlayers);
    const theirHouses = allHouses.filter((h) => h.ownerId && String(h.ownerId) === String(target._id));

    for (let i = 0; i < myHouses.length; i += 1) {
      applyTileOwner(myHouses[i], target, myHouses[i].tier || 1);
      await myHouses[i].save();
      affectedTiles.push(myHouses[i].toObject());
    }
    for (let i = 0; i < theirHouses.length; i += 1) {
      applyTileOwner(theirHouses[i], player, theirHouses[i].tier || 1);
      await theirHouses[i].save();
      affectedTiles.push(theirHouses[i].toObject());
    }

    return {
      logType: 'property',
      moneyDelta: 0,
      energyDelta: 0,
      vfx: { type: 'black_hole', tileIndices: affectedTiles.map((t) => t.tileIndex) },
      affectedPlayers,
      affectedTiles,
      headline: `ช็อกทั้งเมือง! ${player.username} สลับอาณาจักรบ้านทั้งหมดกับ ${target.username}!`,
      detail: `${player.username} ได้ไป ${theirHouses.length} หลัง ⇄ ${target.username} ได้ไป ${myHouses.length} หลัง!`,
      eventCard: {
        kind: 'property_mayhem',
        badge: 'สลับอาณาจักรบ้าน • PM_04',
        title: `สลับโฉนดบ้านทั้งเมืองกับ ${target.username}!`,
        subtitle: `คุณได้ ${theirHouses.length} หลัง ⇄ ${target.username} ได้ ${myHouses.length} หลัง`,
        description: `การ์ดพลิกฟ้าคว่ำแผ่นดิน! บ้านทุกหลังบนกระดานระหว่างคุณกับ ${target.avatarEmoji} ${target.username} ถูกสลับเฉดสีเจ้าของกันหมดทันที!`,
        accent: '#7E6BC4',
        soft: '#EFEAFD',
        steps: [
          ['🏘️', `เดิม ${myHouses.length} หลัง`, `ของ ${player.username}`, 'zero'],
          ['🔄', 'สลับอาณาจักร!', `คู่สลับ: ${target.username}`, 'miracle'],
          ['👑', `ใหม่ ${theirHouses.length} หลัง!`, 'เปลี่ยนสีทั้งกระดาน!', 'miracle']
        ],
        pills: [`คุณได้ ${theirHouses.length} หลัง`, `${target.username} ได้ ${myHouses.length} หลัง`]
      }
    };
  }

  // 🌊 PM_05: คลื่นพลิกขั้นทั้งด้าน (ขั้น 1 <-> ขั้น 3!)
  if (chosen === 'PM_TIER_INVERSION') {
    const side = Math.floor(Math.random() * 4);
    const sideHouses = allHouses.filter((t) => Math.floor(t.tileIndex / 10) === side && t.ownerId);
    for (let i = 0; i < sideHouses.length; i += 1) {
      const h = sideHouses[i];
      if (h.tier === 1) h.tier = 3;
      else if (h.tier === 3) h.tier = 1;
      else h.tier = 2;
      await h.save();
      affectedTiles.push(h.toObject());
    }
    const zoneName = TILES[side * 10 + 2]?.zoneName || `ด้านที่ ${side + 1}`;
    return {
      logType: 'property',
      moneyDelta: 0,
      energyDelta: 0,
      vfx: { type: 'white_hole', tileIndices: sideHouses.map((h) => h.tileIndex) },
      affectedPlayers,
      affectedTiles,
      headline: `คลื่นพลิกขั้น! โซน ${zoneName} บ้านขั้น 1 พุ่งเป็นขั้น 3 ส่วนขั้น 3 ยุบเหลือขั้น 1!`,
      detail: `กระทบตึก 3D ทั้งหมด ${sideHouses.length} หลังในฝั่ง ${zoneName}`,
      eventCard: {
        kind: 'property_mayhem',
        badge: 'คลื่นพลิกขั้นอสังหาฯ • PM_05',
        title: `พลิกขั้นบ้านทั้งโซน ${zoneName}!`,
        subtitle: 'ขั้น 1 ➔ ขั้น 3 • ขั้น 3 ➔ ขั้น 1',
        description: `คลื่นพลังงานพัดผ่านโซน ${zoneName}! กระท่อมขั้น 1 งอกพรวดเป็นวิลล่าขั้น 3 ส่วนวิลล่าหรูขั้น 3 ยุบเหลือขั้น 1 พร้อมกันทั้งแถบ!`,
        accent: '#3B9AB2',
        soft: '#DCF3F8',
        steps: [
          ['🌊', `โซน ${zoneName}`, `กระทบ ${sideHouses.length} หลัง`, 'miracle'],
          ['📈', 'ขั้น 1 ➔ ขั้น 3', 'กระท่อมโตเป็นวิลล่า!', 'win'],
          ['📉', 'ขั้น 3 ➔ ขั้น 1', 'วิลล่ายุบเหลือขั้น 1!', 'divide']
        ],
        pills: [`โซน ${zoneName}`, `พลิกขั้น ${sideHouses.length} หลัง`]
      }
    };
  }

  // 🧲 PM_06: แม่เหล็กดูดเหยื่อข้ามกระดานมาเหยียบแลนด์มาร์ก/บ้านหรูของเรา!
  if (chosen === 'PM_TOLL_SUMMON' && otherPlayers.length >= 1) {
    const myProps = await TileState.find({ ownerId: player._id }).sort({ tier: -1 });
    const bestProp = myProps[0];
    const victim = pickRandom(otherPlayers);

    if (bestProp) {
      const propMeta = TILES[bestProp.tileIndex];
      const tier = Math.max(1, bestProp.tier || 1);
      const toll =
        propMeta.type === 'landmark'
          ? victim.money > 0
            ? Math.max(500, Math.floor(victim.money * ((tier * 15) / 100)))
            : gameRules.minDebtTollFee * tier
          : Math.round((propMeta.baseValue || 1500) * gameRules.houseRentRatePerTier * tier);

      const tax = Math.floor(toll * (gameRules.jackpotTaxPercent / 100));
      const net = toll - tax;
      victim.money -= toll;
      player.money += net;
      world.jackpotPot = (world.jackpotPot || 0) + tax;

      // ย้ายตัวหมากเหยื่อมาที่ช่องอสังหาฯ ของเราถ้าช่องนั้นไม่มีใครยืนอยู่
      let summonedTo = victim.position;
      if (!bestProp.occupantId) {
        if (victim.position !== 0) {
          const oldT = await TileState.findOneAndUpdate(
            { tileIndex: victim.position, occupantId: victim._id },
            { $set: { occupantId: null, occupantName: null } },
            { new: true }
          );
          if (oldT) affectedTiles.push(oldT.toObject());
        }
        victim.position = bestProp.tileIndex;
        bestProp.occupantId = victim._id;
        bestProp.occupantName = victim.username;
        await bestProp.save();
        affectedTiles.push(bestProp.toObject());
        summonedTo = bestProp.tileIndex;
      }

      await victim.save();
      affectedPlayers.push(victim);

      return {
        logType: 'toll',
        moneyDelta: net,
        energyDelta: 0,
        vfx: { type: 'black_hole', tileIndices: [bestProp.tileIndex] },
        summonedPlayers: [{ playerId: String(victim._id), toTile: summonedTo }],
        affectedPlayers,
        affectedTiles,
        headline: `แม่เหล็กดูดเหยื่อ! ${player.username} ลาก ${victim.username} มาเหยียบ ${propMeta.name} เก็บ +${net.toLocaleString()} ฿!`,
        detail: `${victim.username} ถูกดูดข้ามกระดานมาจ่ายค่าผ่านทาง (กองกลาง +${tax.toLocaleString()} ฿)`,
        eventCard: {
          kind: 'property_mayhem',
          badge: 'แม่เหล็กดูดเหยื่อ • PM_06',
          title: `ดูด ${victim.username} มาเชือดที่ ${propMeta.name}!`,
          subtitle: `เก็บค่าผ่านทางสุทธิ +${net.toLocaleString()} ฿`,
          description: `แม่เหล็กแรงสูงลากตัว ${victim.avatarEmoji} ${victim.username} ข้ามกระดานมาลงที่ ${propMeta.name} (ขั้น ${tier}) ของคุณและบังคับจ่ายค่าผ่านทางทันที!`,
          accent: '#D98A4E',
          soft: '#FDECD8',
          steps: [
            ['🧲', 'เปิดแม่เหล็ก!', `ล็อกเป้า ${victim.username}`, 'miracle'],
            ['🏰', propMeta.name, `อสังหาฯ ขั้น ${tier} ของคุณ`, 'win'],
            ['💰', `+${net.toLocaleString()} ฿`, 'เก็บค่าผ่านทางสดๆ!', 'miracle']
          ],
          pills: [`+${net.toLocaleString()} ฿`, `เหยื่อ: ${victim.username}`]
        }
      };
    }
  }

  // 🍌 DROP_BANANA: วางกับดักเปลือกกล้วย 2 ชิ้นลงบนกระดาน 3D!
  if (chosen === 'DROP_BANANA') {
    const placed = [];
    for (let i = 0; i < 2; i += 1) {
      const tile = await placeBoardItemOnTile({
        type: 'banana',
        amount: 0,
        ownerId: player._id,
        ownerName: player.username,
        ownerColor: player.avatarColor,
        ownerEmoji: player.avatarEmoji
      });
      if (tile) {
        affectedTiles.push(tile);
        placed.push(`#${tile.tileIndex}`);
      }
    }

    return {
      logType: 'trap',
      moneyDelta: 0,
      energyDelta: 0,
      affectedPlayers,
      affectedTiles,
      headline: `วางกับดัก! ${player.username} โปรยเปลือกกล้วย 🍌 ไว้ที่ช่อง ${placed.join(' และ ')}!`,
      detail: 'ใครเดินมาเหยียบจะลื่นถอยหลัง 4 ช่องทันที (เจ้าของรอด)',
      eventCard: {
        kind: 'trap_place',
        badge: 'วางกับดัก 3D • เปลือกกล้วย',
        title: `วางเปลือกกล้วยดักเพื่อน 2 จุด!`,
        subtitle: `ปักบนกระดานที่ช่อง ${placed.join(' และ ')}`,
        description: `เปลือกกล้วย 3D ถูกวางลงบนพื้นกระดานแล้ว! ผู้เล่นคนอื่นที่เดินมาเหยียบจะลื่นพรืดถอยหลังทันที ${gameRules.bananaSlipSteps} ช่อง (ตัวคุณเดินผ่านไม่ลื่น)`,
        accent: '#D49A2A',
        soft: '#FEF5D6',
        steps: [
          ['🍌', 'โปรยเปลือกกล้วย', 'วางไว้ 2 จุดบนกระดาน', 'win'],
          ['📍', placed.join(' & '), 'มองเห็นสดๆ บนช่อง 3D', 'zero'],
          ['💨', `ลื่นถอย ${gameRules.bananaSlipSteps} ช่อง`, 'รอดูเพื่อนไถลได้เลย!', 'miracle']
        ],
        pills: [`วางช่อง ${placed.join(', ')}`, 'เจ้าของเดินผ่านฟรี']
      }
    };
  }

  // 🐈 DROP_CAT_TRAP: วางแมวส้มดักปล้นลงบนกระดาน 3D!
  if (chosen === 'DROP_CAT_TRAP') {
    const tile = await placeBoardItemOnTile({
      type: 'cat_trap',
      amount: 0,
      ownerId: player._id,
      ownerName: player.username,
      ownerColor: player.avatarColor,
      ownerEmoji: player.avatarEmoji
    });
    if (tile) affectedTiles.push(tile);

    return {
      logType: 'trap',
      moneyDelta: 0,
      energyDelta: 0,
      affectedPlayers,
      affectedTiles,
      headline: `วางกับดัก! ${player.username} ส่งแมวส้ม 🐈 ไปซุ่มดักปล้นที่ช่อง #${tile?.tileIndex}!`,
      detail: `ใครเดินมาเหยียบโดนตะปบ ${gameRules.catTrapStealPercent}% คาบกลับมาให้ ${player.username}`,
      eventCard: {
        kind: 'trap_place',
        badge: 'วางกับดัก 3D • แมวส้มดักปล้น',
        title: `ส่งแมวส้มไปซุ่มที่ช่อง #${tile?.tileIndex}!`,
        subtitle: TILES[tile?.tileIndex || 1]?.name || '',
        description: `เจ้าแมวส้มนั่งจ้องอยู่บนช่อง #${tile?.tileIndex} แล้ว! เพื่อนคนไหนเดินมาเหยียบจะโดนตะปบฉกเงิน ${gameRules.catTrapStealPercent}% คาบกลับมาส่งถึงมือคุณทันที`,
        accent: '#D98A4E',
        soft: '#FDECD8',
        steps: [
          ['🐈', 'แมวส้มซุ่มโป่ง!', `ปักหลักที่ช่อง #${tile?.tileIndex}`, 'win'],
          ['🥷', `ดักฉก ${gameRules.catTrapStealPercent}%`, 'คนวางเดินผ่านไม่โดน', 'miracle'],
          ['💰', 'คาบมาส่งให้คุณ!', 'รอนับเงินสบายๆ', 'win']
        ],
        pills: [`ซุ่มที่ช่อง #${tile?.tileIndex}`, `ฉก ${gameRules.catTrapStealPercent}%`]
      }
    };
  }

  // 👛 DROP_LOST_WALLET: ทำกระเป๋าตังค์หล่นบนพื้นช่อง 3D!
  if (chosen === 'DROP_LOST_WALLET') {
    const dropAmt =
      player.money > 800
        ? Math.min(3500, Math.max(500, Math.round(player.money * 0.25)))
        : 600;
    const actuallyPaid = player.money > 0 ? dropAmt : 0;
    if (actuallyPaid > 0) player.money -= actuallyPaid;

    const tile = await placeBoardItemOnTile({
      type: 'lost_wallet',
      amount: dropAmt,
      ownerId: player._id,
      ownerName: player.username,
      ownerColor: player.avatarColor,
      ownerEmoji: player.avatarEmoji
    });
    if (tile) affectedTiles.push(tile);

    return {
      logType: 'drop',
      moneyDelta: -actuallyPaid,
      energyDelta: 0,
      affectedPlayers,
      affectedTiles,
      headline: `กระเป๋าหล่น! ${player.username} ทำกระเป๋าตังค์ ${dropAmt.toLocaleString()} ฿ ตกไว้ที่ช่อง #${tile?.tileIndex}!`,
      detail: 'ใครเดินไปตกช่องนั้นก่อนเก็บเงินสดยกกระเป๋าไปเลย!',
      eventCard: {
        kind: 'drop_item',
        badge: 'สมบัติตกบนกระดาน • กระเป๋าตังค์หล่น',
        title: `ทำกระเป๋าตังค์หล่นที่ช่อง #${tile?.tileIndex}!`,
        subtitle: `ยอดเงินในกระเป๋า ${dropAmt.toLocaleString()} ฿`,
        description:
          actuallyPaid > 0
            ? `มัวแต่เดินเต้นดุ๊กดิ๊กจนทำเงิน ${dropAmt.toLocaleString()} ฿ หล่นปักอยู่บนช่อง #${tile?.tileIndex}! รีบเดินกลับไปเก็บก่อนเพื่อนจะฉกไปกินนะ`
            : `คุณกำลังติดหนี้ เทศบาลเลยเสกกระเป๋าตังค์ปริศนา ${dropAmt.toLocaleString()} ฿ ไปวางล่อไว้ที่ช่อง #${tile?.tileIndex} ให้ทุกคนแย่งกัน!`,
        accent: '#C95B49',
        soft: '#FCE8E4',
        steps: [
          ['🕺', 'เดินเต้นดุ๊กดิ๊ก', 'กระเป๋าหลุดมือ!', 'tax'],
          ['👛', `${dropAmt.toLocaleString()} ฿`, `ตกอยู่ช่อง #${tile?.tileIndex}`, 'divide'],
          ['🏃', 'ใครถึงก่อนได้ก่อน!', 'มองเห็นป้ายบนกระดาน 3D', 'zero']
        ],
        pills: [`ตกช่อง #${tile?.tileIndex}`, `${dropAmt.toLocaleString()} ฿`]
      }
    };
  }

  // 🍪 DROP_COOKIE_TIN: ฝังกระป๋องคุกกี้แดงไว้ใต้ช่อง 3D (ขุดเจอรับ x1.25!)
  if (chosen === 'DROP_COOKIE_TIN') {
    const buryAmt =
      player.money > 1000
        ? Math.min(3200, Math.max(600, Math.round(player.money * 0.28)))
        : 800;
    const paid = player.money > 0 ? buryAmt : 0;
    if (paid > 0) player.money -= paid;

    const tile = await placeBoardItemOnTile({
      type: 'cookie_tin',
      amount: buryAmt,
      ownerId: player._id,
      ownerName: player.username,
      ownerColor: player.avatarColor,
      ownerEmoji: player.avatarEmoji
    });
    if (tile) affectedTiles.push(tile);

    const maturePreview = Math.round(buryAmt * (gameRules.cookieMatureMultiplier || 1.25));
    return {
      logType: 'drop',
      moneyDelta: -paid,
      energyDelta: 0,
      affectedPlayers,
      affectedTiles,
      headline: `ฝังสมบัติ! ${player.username} ฝังกระป๋องคุกกี้แดง 🍪 ไว้ที่ช่อง #${tile?.tileIndex} (รอขุด ${maturePreview.toLocaleString()} ฿)`,
      detail: 'ใครเดินมาขุดเจอก่อนรับเงินงอกเงย ×1.25 เท่าทันที!',
      eventCard: {
        kind: 'drop_item',
        badge: 'สมบัติฝังดิน 3D • กระป๋องคุกกี้แดง',
        title: `ฝังกระป๋องคุกกี้แดงที่ช่อง #${tile?.tileIndex}!`,
        subtitle: `มูลค่าเมื่อขุดเจอ ${maturePreview.toLocaleString()} ฿ (×1.25)`,
        description: `แอบซ่อนเงิน ${buryAmt.toLocaleString()} ฿ ในกระป๋องคุกกี้แดงแล้วฝังไว้ที่ช่อง #${tile?.tileIndex} ใครมาขุดเจอจะได้เงินงอกเงยเป็น ${maturePreview.toLocaleString()} ฿!`,
        accent: '#D98A4E',
        soft: '#FDECD8',
        steps: [
          ['🍪', 'กระป๋องคุกกี้แดง', `ฝังไว้ ${buryAmt.toLocaleString()} ฿`, 'tax'],
          ['📍', `พิกัดช่อง #${tile?.tileIndex}`, 'ปักไอคอนบนพื้น 3D', 'zero'],
          ['💎', `งอกเป็น ${maturePreview.toLocaleString()}`, 'ใครขุดเจอก่อนรวยเละ!', 'miracle']
        ],
        pills: [`ฝังช่อง #${tile?.tileIndex}`, `ขุดได้ ${maturePreview.toLocaleString()} ฿`]
      }
    };
  }

  // ☯️ MIRACLE_POLARITY_OR_PHOENIX: พลิกขั้วหนี้ <-> เงินสด หรือฟีนิกซ์ลูกหนี้!
  if (chosen === 'MIRACLE_POLARITY_OR_PHOENIX') {
    if (player.money < 0) {
      const debt = Math.abs(player.money);
      const phoenixBonus = Math.min(4500, Math.max(1200, Math.round(debt * 0.45)));
      const totalGain = debt + phoenixBonus;
      player.money = phoenixBonus;
      return {
        logType: 'fate',
        moneyDelta: totalGain,
        energyDelta: 0,
        affectedPlayers,
        affectedTiles,
        headline: `แจ็กพอตฟีนิกซ์! ${player.username} เกิดใหม่จากกองหนี้ ล้างหนี้เกลี้ยงแถม +${phoenixBonus.toLocaleString()} ฿!`,
        detail: `ปลดหนี้ ${debt.toLocaleString()} ฿ และพลิกกลับมามีเงินสดทันที`,
        eventCard: {
          kind: 'fate',
          badge: 'ปาฏิหาริย์ฟีนิกซ์ • พลิกชีวิตลูกหนี้',
          title: `ฟีนิกซ์จุติ! พลิกหนี้เป็น +${phoenixBonus.toLocaleString()} ฿`,
          subtitle: `ล้างหนี้เดิม ${debt.toLocaleString()} ฿ หมดจด`,
          description: 'เปลวไฟนกฟีนิกซ์เผาสัญญาหนี้ของคุณจนหมดสิ้น พร้อมเสกเงินขวัญถุงก้อนโตให้กลับมาผงาดในเมืองทันที!',
          accent: '#D98A4E',
          soft: '#FDECD8',
          steps: [
            ['🔥', `หนี้เดิม -${debt.toLocaleString()}`, 'จุดต่ำสุดของชีวิต', 'tax'],
            ['🦅', 'ฟีนิกซ์จุติ!', 'เผาสมุดหนี้ 100%', 'miracle'],
            ['👑', `+${phoenixBonus.toLocaleString()} ฿`, 'พลิกมารวยทันที!', 'miracle']
          ],
          pills: [`ล้างหนี้ +${debt.toLocaleString()} ฿`, `โบนัส +${phoenixBonus.toLocaleString()} ฿`]
        }
      };
    }

    const bonus = 2400;
    player.money += bonus;
    return {
      logType: 'fate',
      moneyDelta: bonus,
      energyDelta: 0,
      affectedPlayers,
      affectedTiles,
      headline: `สลากเมืองโคซี่แตก! ${player.username} รับแจ็กพอต +${bonus.toLocaleString()} ฿!`,
      detail: 'รับเงินสดเข้ากระเป๋าทันที',
      eventCard: {
        kind: 'fate',
        badge: 'โชคชะตา • สลากเมืองโคซี่',
        title: `ถูกรางวัลแจ็กพอต +${bonus.toLocaleString()} ฿!`,
        subtitle: 'ดวงพุ่งสุดขีดประจำวัน',
        description: 'เสียงระฆังทองคำดังลั่นเมือง คุณคว้ารางวัลใหญ่เข้ากระเป๋าเต็มๆ ทันที!',
        accent: '#D49A2A',
        soft: '#FEF5D6',
        steps: [
          ['7️⃣', 'LUCKY', 'เลขมงคลเรียงตอง', 'win'],
          ['🔔', 'ระฆังทองดังลั่น!', 'แจ็กพอตแตกกลางเมือง', 'miracle'],
          ['💰', `+${bonus.toLocaleString()} ฿`, 'เข้ากระเป๋าทันที!', 'miracle']
        ],
        pills: [`+${bonus.toLocaleString()} ฿`]
      }
    };
  }

  // ☕ MIRACLE_ESPRESSO_SHIELD: กาแฟเติมเต๋า + โล่กันศาล
  player.rollEnergy += 3;
  player.shields = (player.shields || 0) + 1;
  return {
    logType: 'fate',
    moneyDelta: 0,
    energyDelta: 3,
    affectedPlayers,
    affectedTiles,
    headline: `เซ็ตเสบียง Cozy! ${player.username} รับลูกเต๋า +3 และโล่กันฟ้องศาล +1!`,
    detail: 'พร้อมเดินลุยยาวๆ และปกป้องแลนด์มาร์ก',
    eventCard: {
      kind: 'fate',
      badge: 'ของขวัญ Cozy • เสบียงนักเดินทาง',
      title: 'รับลูกเต๋า +3 และโล่กันศาล +1!',
      subtitle: 'กาแฟดริปอุ่นๆ + ทนายความประจำบ้าน',
      description: 'เติมพลังเดินต่อทันทีอีก 3 ลูก พร้อมรับโล่คุ้มครองแลนด์มาร์ก 1 ชิ้น!',
      accent: '#2A9D8F',
      soft: '#DCF5F0',
      steps: [
        ['☕', 'กาแฟดริปอุ่น', 'เติมพลังเต๋า +3 ลูก', 'win'],
        ['🛡️', 'ทนายประจำบ้าน', 'โล่กันฟ้องศาล +1', 'miracle'],
        ['✨', 'พร้อมลุยต่อ!', 'เดินได้ทันที', 'win']
      ],
      pills: ['เต๋า +3 ลูก', 'โล่กันศาล +1']
    }
  };
}

// ==========================================
// HOUSE COMBO TWIST: สุ่มอีเวนต์ป่วนพ่วงท้ายตอนเดินตกช่องบ้าน (รวมจบในการ์ดเดียว!)
// ==========================================
async function resolveHouseComboTwist(player, tileMeta, world) {
  if (Math.random() > (gameRules.houseComboEventChance ?? 0.65)) return null;

  const affectedTiles = [];
  const roll = Math.random() * 100;

  // 1. ยึดพ่วงข้างบ้านฟรี! (18%)
  if (roll < 18) {
    const neighborCandidates = [tileMeta.index - 1, tileMeta.index + 1].filter((idx) =>
      HOUSE_INDICES.includes(idx)
    );
    if (neighborCandidates.length > 0) {
      const nIdx = pickRandom(neighborCandidates);
      const nDoc = await TileState.findOne({ tileIndex: nIdx });
      if (nDoc && String(nDoc.ownerId || '') !== String(player._id)) {
        const prevOwner = nDoc.ownerName;
        applyTileOwner(nDoc, player, 1);
        await nDoc.save();
        affectedTiles.push(nDoc.toObject());
        const nMeta = TILES[nIdx];
        return {
          moneyDelta: 0,
          affectedTiles,
          vfx: { type: 'white_hole', tileIndices: [nIdx] },
          comboSection: {
            badge: 'อีเวนต์พ่วง • ยึดพ่วงข้างบ้านฟรี!',
            icon: '🏘️',
            title: `ยึดบ้านข้างๆ #${nIdx} (${nMeta.name}) แถมฟรี!`,
            description: prevOwner
              ? `ชิงพื้นที่ติดกันจาก ${prevOwner} เปลี่ยนเป็นเฉดสีของคุณพ่วงมาทันที!`
              : 'แถมบ้านช่องติดกันเป็นขั้น 1 ฟรีทันที ลุ้นครบเซ็ต 3 หลัง ×1.5!',
            accent: '#2A9D8F',
            soft: '#DCF5F0'
          }
        };
      }
    }
  }

  // 2. วางกับดักเปลือกกล้วยดักหน้าบ้าน! (22%)
  if (roll < 40) {
    const aheadIdx = (tileMeta.index + 2) % 40;
    const placed = await placeBoardItemOnTile(
      {
        type: 'banana',
        amount: 0,
        ownerId: player._id,
        ownerName: player.username,
        ownerColor: player.avatarColor,
        ownerEmoji: player.avatarEmoji
      },
      aheadIdx
    );
    if (placed) {
      affectedTiles.push(placed);
      return {
        moneyDelta: 0,
        affectedTiles,
        comboSection: {
          badge: 'อีเวนต์พ่วง • แอบวางเปลือกกล้วย!',
          icon: '🍌',
          title: `วางเปลือกกล้วยดักไว้ที่ช่อง #${placed.tileIndex}!`,
          description: `คนอื่นที่เดินมาเหยียบช่อง #${placed.tileIndex} จะลื่นไถลถอยหลัง ${gameRules.bananaSlipSteps} ช่องทันที!`,
          accent: '#D49A2A',
          soft: '#FEF5D6'
        }
      };
    }
  }

  // 3. ส่งแมวส้มไปซุ่มดักปล้น! (18%)
  if (roll < 58) {
    const placed = await placeBoardItemOnTile({
      type: 'cat_trap',
      amount: 0,
      ownerId: player._id,
      ownerName: player.username,
      ownerColor: player.avatarColor,
      ownerEmoji: player.avatarEmoji
    });
    if (placed) {
      affectedTiles.push(placed);
      return {
        moneyDelta: 0,
        affectedTiles,
        comboSection: {
          badge: 'อีเวนต์พ่วง • แมวส้มออกลาดตระเวน!',
          icon: '🐈',
          title: `แมวส้มของคุณไปซุ่มดักปล้นที่ช่อง #${placed.tileIndex}!`,
          description: `เพื่อนคนไหนเดินตกช่อง #${placed.tileIndex} โดนตะปบ ${gameRules.catTrapStealPercent}% ส่งมาให้คุณทันที`,
          accent: '#D98A4E',
          soft: '#FDECD8'
        }
      };
    }
  }

  // 4. หลุมดำจิ๋วดูดยึดบ้านเพื่อน 1 หลัง! (14%)
  if (roll < 72) {
    const enemies = await TileState.find({
      tileIndex: { $in: HOUSE_INDICES },
      ownerId: { $nin: [null, player._id] }
    });
    if (enemies.length > 0) {
      const target = pickRandom(enemies);
      const oldName = target.ownerName || 'เพื่อน';
      applyTileOwner(target, player, Math.max(1, (target.tier || 1) - 1));
      await target.save();
      affectedTiles.push(target.toObject());
      return {
        moneyDelta: 0,
        affectedTiles,
        vfx: { type: 'black_hole', tileIndices: [target.tileIndex] },
        comboSection: {
          badge: 'อีเวนต์พ่วง • หลุมดำจิ๋วดูดบ้าน!',
          icon: '🕳️',
          title: `หลุมดำจิ๋วฉกบ้าน #${target.tileIndex} จาก ${oldName}!`,
          description: `${TILES[target.tileIndex].name} ถูกดูดข้ามกระดานเปลี่ยนสีเป็นของคุณทันที!`,
          accent: '#6D4AFF',
          soft: '#EFEAFF'
        }
      };
    }
  }

  // 5. ทำกระเป๋าตังค์หล่นไว้แถวบ้าน! (12%)
  if (roll < 84) {
    const dropAmt = player.money > 800 ? Math.min(1800, Math.max(400, Math.round(player.money * 0.14))) : 500;
    const paid = player.money > 0 ? dropAmt : 0;
    if (paid > 0) player.money -= paid;
    const placed = await placeBoardItemOnTile({
      type: 'lost_wallet',
      amount: dropAmt,
      ownerId: player._id,
      ownerName: player.username,
      ownerColor: player.avatarColor,
      ownerEmoji: player.avatarEmoji
    });
    if (placed) {
      affectedTiles.push(placed);
      return {
        moneyDelta: -paid,
        affectedTiles,
        comboSection: {
          badge: 'อีเวนต์พ่วง • ทำกระเป๋าหล่น!',
          icon: '👛',
          title: `กระเป๋าเงิน ${dropAmt.toLocaleString()} ฿ หล่นไปปักที่ช่อง #${placed.tileIndex}!`,
          description: 'รีบเดินไปเก็บก่อนเพื่อนจะคว้าไปกินนะ!',
          accent: '#C95B49',
          soft: '#FCE8E4'
        }
      };
    }
  }

  // 6. มุกประจำวันสั้นๆ (ขุดเจอไหทองปู่ทวด หรือ กาแฟหกใส่แผงไฟ) (16%)
  if (Math.random() < 0.55) {
    const treasure = 1200;
    player.money += treasure;
    return {
      moneyDelta: treasure,
      affectedTiles,
      comboSection: {
        badge: 'อีเวนต์พ่วง • ปาฏิหาริย์ใต้พื้นบ้าน',
        icon: '🏺',
        title: `ขุดเจอไหทองปู่ทวดใต้พื้นรับ +${treasure.toLocaleString()} ฿!`,
        description: 'ระหว่างจัดบ้านดันไปแงะเจอไหทองคำโบราณซ่อนอยู่ใต้กระถางต้นไม้!',
        accent: '#2A9D8F',
        soft: '#DCF5F0'
      }
    };
  }

  const fee = 750;
  player.money -= fee;
  world.jackpotPot = (world.jackpotPot || 0) + Math.round(fee * 0.6);
  return {
    moneyDelta: -fee,
    affectedTiles,
    comboSection: {
      badge: 'อีเวนต์พ่วง • หายนะประจำวัน',
      icon: '⚡',
      title: `แมวส้มข้างบ้านฉี่ใส่แผงไฟบ้านใหม่ -${fee.toLocaleString()} ฿!`,
      description: 'ต้องจ้างช่างไฟด่วน (60% ของค่าซ่อมไหลขึ้นป้ายกองกลางมุม 3)',
      accent: '#C95B49',
      soft: '#FCE8E4'
    }
  };
}

module.exports = {
  resolveMegaBoardChaos,
  resolveHouseComboTwist
};