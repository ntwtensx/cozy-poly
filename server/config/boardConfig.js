// นิยามกระดาน 40 ช่อง (Index 0-39) แก้จุดเดียวเปลี่ยนทั้ง Server และ Client
// Grid 11x11 เมื่อหมุน rotateZ(45deg):
// Index 0 (11,11) = ล่างกลาง | Index 10 (11,1) = ซ้าย | Index 20 (1,1) = บนกลาง | Index 30 (1,11) = ขวา

const ZONES = {
  0: { id: 'cafe', name: 'Morning Cafe', accent: '#D98A4E', soft: '#FDECD8' },
  1: { id: 'pier', name: 'Sunlit Pier', accent: '#3B9AB2', soft: '#DCF3F8' },
  2: { id: 'garden', name: 'Glasshouse Garden', accent: '#5A9A6E', soft: '#E0F3E5' },
  3: { id: 'loft', name: 'Starlight Loft', accent: '#8A6BC1', soft: '#EDE6FA' }
};

const HOUSE_NAMES = {
  2: 'บ้านขนมปังอุ่น', 3: 'ร้านกาแฟดริป', 4: 'โรงคั่วเมล็ดหอม',
  6: 'สตูดิโอเซรามิก', 7: 'บ้านชาคาโมมายล์', 8: 'เบเกอรี่ริมทาง',
  12: 'กระท่อมเปลญวน', 13: 'ท่าเรือแสงเช้า', 14: 'คาเฟ่ไอติมเกลือทะเล',
  16: 'บ้านประภาคารจิ๋ว', 17: 'ร้านโปสการ์ดคลื่น', 18: 'เกสต์เฮาส์ลมทะเล',
  22: 'เรือนกระจกเฟิร์น', 23: 'ร้านดอกไม้อบแห้ง', 24: 'สวนสมุนไพรหอม',
  26: 'บ้านต้นไม้ไม้สน', 27: 'ห้องสมุดใบชา', 28: 'เรือนกระจกผีเสื้อ',
  32: 'ลอฟต์โคมไฟอุ่น', 33: 'ร้านแผ่นเสียงไวนิล', 34: 'ดาดฟ้าดูดาว',
  36: 'ห้องภาพฟิล์มสี', 37: 'บาร์โกโก้เที่ยงคืน', 38: 'หอดูดาวกระจก'
};

const LANDMARKS = {
  5: { name: 'หอนาฬิกาคาราเมล', baseValue: 5000 },
  15: { name: 'ประภาคารปลายฟ้า', baseValue: 6000 },
  25: { name: 'วิหารพฤกษาแก้ว', baseValue: 7000 },
  35: { name: 'หอคอยแสงดาว', baseValue: 8000 }
};

function getGridPosition(index) {
  if (index <= 10) return { row: 11, col: 11 - index };
  if (index <= 20) return { row: 11 - (index - 10), col: 1 };
  if (index <= 30) return { row: 1, col: 1 + (index - 20) };
  return { row: 1 + (index - 30), col: 11 };
}

const TILES = Array.from({ length: 40 }, (_, index) => {
  const side = Math.floor(index / 10);
  const posInSide = index % 10;
  const grid = getGridPosition(index);
  const zone = ZONES[side];

  // 4 มุมหลัก
  if (index === 0) {
    return {
      index, side, grid, type: 'corner_start',
      name: 'จุดเริ่มต้น',
      subtitle: 'Start Hub',
      description: 'จุดปลอดภัย ยืนซ้อนได้ วนครบรับเงินและสะสมเกจพลิกโลก',
      accent: '#C97B4B', soft: '#FFF4E6'
    };
  }
  if (index === 10) {
    return {
      index, side, grid, type: 'corner_flip_island',
      name: 'เกาะชายหาดสวรรค์',
      flippedName: 'เดินทางไปหลงป่า',
      subtitle: 'Paradise Island',
      flippedSubtitle: 'Warp to Forest',
      description: 'พักร้อนรับโบนัส (เมื่อโลกพลิก จะถูกส่งวาร์ปไปมุมป่าทันที)',
      accent: '#2A9D8F', soft: '#D8F5F0',
      flippedAccent: '#9E4747', flippedSoft: '#FCE4E4'
    };
  }
  if (index === 20) {
    return {
      index, side, grid, type: 'corner_jackpot',
      name: 'เงินฟรีมีท่องเที่ยว',
      subtitle: 'Jackpot & Travel',
      description: 'กวาดเงินกองกลางทั้งหมด พร้อมรับตั๋วเที่ยวฟรีเลือกวาร์ปได้',
      accent: '#D49A2A', soft: '#FEF5D6'
    };
  }
  if (index === 30) {
    return {
      index, side, grid, type: 'corner_flip_forest',
      name: 'พลัดเรือไปติดเกาะ',
      flippedName: 'ป่าแห่งความร่มเย็น',
      subtitle: 'Shipwreck to Island',
      flippedSubtitle: 'Peaceful Forest',
      description: 'ถูกส่งวาร์ปกลับไปมุมเกาะ (เมื่อโลกพลิก จะกลายเป็นป่าเยียวยาหนี้)',
      accent: '#B55D4C', soft: '#FDE8E2',
      flippedAccent: '#3E8E63', flippedSoft: '#DCF5E6'
    };
  }

  // ช่อง 1 และ 8 ของทุกด้าน = การ์ดโชคชะตา
  if (posInSide === 1 || posInSide === 9) {
    return {
      index, side, grid, type: 'fate',
      name: 'การ์ดโชคชะตา',
      subtitle: 'Fate Card',
      description: 'จั่วการ์ดแห่งชะตา จุดพลิกผันของทั้งเศรษฐีและลูกหนี้',
      accent: '#C46D8A', soft: '#FBE8F0'
    };
  }

  // จุดกึ่งกลางด้าน = แลนด์มาร์ก 5 ขั้น
  if (posInSide === 5) {
    const lm = LANDMARKS[index];
    return {
      index, side, grid, type: 'landmark',
      name: lm.name,
      subtitle: `${zone.name} Landmark`,
      description: 'แลนด์มาร์กประจำถิ่น 5 ขั้น (ค่าผ่านทาง 15% x ขั้น และมีสิทธิ์ฟ้องศาล)',
      maxTier: 5,
      baseValue: lm.baseValue,
      zoneName: zone.name,
      accent: zone.accent,
      soft: zone.soft
    };
  }

  // ช่องบ้าน 24 หลัง (3 ขั้น)
  return {
    index, side, grid, type: 'house',
    name: HOUSE_NAMES[index] || `บ้านโซน ${side + 1}`,
    subtitle: zone.name,
    description: 'โซนบ้านพักอาศัย อัปเกรดได้สูงสุด 3 ขั้น',
    maxTier: 3,
    baseValue: 1200 + side * 400,
    zoneName: zone.name,
    accent: zone.accent,
    soft: zone.soft
  };
});

module.exports = { ZONES, TILES };