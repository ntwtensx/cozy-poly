// กองการ์ดโชคชะตากำหนด (เพิ่มการ์ดใหม่ได้ในไฟล์นี้และไปผูกเคสใน fateResolver.js)
module.exports = [
  // 1. พลิกฟ้าคว่ำแผ่นดิน (Chaos & Swap)
  {
    id: 'wealth_swap',
    category: 'chaos',
    badge: 'พลิกฟ้าคว่ำแผ่นดิน',
    title: 'สลับกระเป๋าฟ้าผ่า',
    description: 'สลับยอดเงินสด (หรือหนี้สิน!) ทั้งหมดในกระเป๋ากับพลเมืองแบบสุ่ม 1 คนทันที',
    accent: '#C95B49',
    soft: '#FCE8E4'
  },
  {
    id: 'robin_hood_tax',
    category: 'chaos',
    badge: 'พลิกฟ้าคว่ำแผ่นดิน',
    title: 'ภาษีคนรวยแบ่งปันเมือง',
    description: 'หักเงิน 18% จากมหาเศรษฐีอันดับ 1 ของเมือง ไปโอนช่วยพลเมืองอันดับบ๊วยทันที',
    accent: '#C95B49',
    soft: '#FCE8E4'
  },
  {
    id: 'position_swap',
    category: 'chaos',
    badge: 'พลิกฟ้าคว่ำแผ่นดิน',
    title: 'สลับที่นั่งข้ามเมือง',
    description: 'สายลมมหัศจรรย์พัดพาคุณสลับจุดยืนบนกระดานกับผู้เล่นอื่นแบบสุ่ม 1 คน',
    accent: '#7E6BC4',
    soft: '#EFEAFD'
  },

  // 2. โอกาสทองลูกหนี้ (Underdog Miracle)
  {
    id: 'debt_miracle',
    category: 'miracle',
    badge: 'โอกาสทองลูกหนี้',
    title: 'ปาฏิหาริย์ปลดหนี้',
    description: 'หากกำลังติดหนี้อยู่ ล้างหนี้ทั้งหมดกลับเป็น 0 ฿ ทันที! (หากไม่เป็นหนี้ รับเงินค่าชา +900 ฿)',
    accent: '#2A9D8F',
    soft: '#DCF5F0'
  },
  {
    id: 'cozy_lottery',
    category: 'miracle',
    badge: 'โอกาสทองลูกหนี้',
    title: 'สลากกินแบ่งเมืองโคซี่',
    description: 'ดวงพุ่งสุดขีด! ถูกรางวัลเทศบาลรับเงินสดเข้ากระเป๋าทันที +3,500 ฿',
    accent: '#D49A2A',
    soft: '#FEF5D6'
  },

  // 3. พายุอสังหา (Property Shakeup)
  {
    id: 'free_upgrade',
    category: 'property',
    badge: 'พายุอสังหา',
    title: 'ช่างไม้ใจดีมาเยือน',
    description: 'อัปเกรดบ้านหรือแลนด์มาร์กของคุณแบบสุ่ม 1 แห่งฟรี +1 ขั้น (หากยังไม่มี รับทุนตั้งตัว +1,800 ฿)',
    accent: '#5A9A6E',
    soft: '#E1F4E7'
  },
  {
    id: 'vacant_deed',
    category: 'property',
    badge: 'พายุอสังหา',
    title: 'โฉนดลึกลับตกหล่น',
    description: 'ได้รับสิทธิ์ถือครองบ้านว่างแบบสุ่ม 1 หลังบนกระดานทันที (หากบ้านเต็มหมด รับ +2,000 ฿)',
    accent: '#5A9A6E',
    soft: '#E1F4E7'
  },
  {
    id: 'landmark_storm',
    category: 'property',
    badge: 'พายุอสังหา',
    title: 'พายุฤดูร้อนถล่มหอคอย',
    description: 'แลนด์มาร์กทุกแห่งบนกระดานที่เกินขั้น 1 จะถูกลดระดับลง 1 ขั้นพร้อมกันทั้งเมือง!',
    accent: '#B55D4C',
    soft: '#FDE8E2'
  },

  // 4. กองกลาง & เศรษฐกิจ (Economy & Jackpot)
  {
    id: 'festival_tax',
    category: 'economy',
    badge: 'เศรษฐกิจเมือง',
    title: 'สมทบทุนเทศกาลฤดูใบไม้ผลิ',
    description: 'บริจาค 12% ของเงินสดที่มี (หรือ 400 ฿ หากติดหนี้) เข้าสู่เงินกองกลางมุม 3',
    accent: '#C46D8A',
    soft: '#FBE8F0'
  },
  {
    id: 'sudden_repair',
    category: 'economy',
    badge: 'เศรษฐกิจเมือง',
    title: 'ค่าซ่อมบำรุงฉุกเฉิน',
    description: 'จ่ายค่าซ่อมแซมด่วน 1,500 ฿ (ติดหนี้ได้) โดยครึ่งหนึ่งจะไหลเข้ากองกลางมุม 3',
    accent: '#B55D4C',
    soft: '#FDE8E2'
  },
  {
    id: 'warm_dividend',
    category: 'economy',
    badge: 'เศรษฐกิจเมือง',
    title: 'วันแบ่งปันรอยยิ้ม',
    description: 'พลเมืองทุกคนในเมืองร่วมใจกันมอบของขวัญให้คุณคนละ 400 ฿',
    accent: '#D98A4E',
    soft: '#FDECD8'
  },

  // 5. ของขวัญ Cozy (Utility)
  {
    id: 'espresso_energy',
    category: 'cozy',
    badge: 'ของขวัญ Cozy',
    title: 'กาแฟดริปเติมพลัง',
    description: 'หอมกรุ่นจนตาสว่าง! ได้รับพลังงานลูกเต๋าเพิ่มทันที +3 ลูก',
    accent: '#D98A4E',
    soft: '#FDECD8'
  },
  {
    id: 'legal_shield',
    category: 'cozy',
    badge: 'ของขวัญ Cozy',
    title: 'ทนายความประจำบ้าน',
    description: 'ได้รับโล่กันฟ้องศาล +1 ชิ้น ไว้ปกป้องแลนด์มาร์กของคุณเมื่อมีคนมายื่นฟ้อง',
    accent: '#2A9D8F',
    soft: '#DCF5F0'
  },
  {
    id: 'travel_voucher',
    category: 'cozy',
    badge: 'ของขวัญ Cozy',
    title: 'บัตรกำนัลนักเดินทาง',
    description: 'รับตั๋วเที่ยวฟรี +1 ใบ พร้อมค่าขนมระหว่างทางอีก +600 ฿',
    accent: '#3B9AB2',
    soft: '#DCF3F8'
  }
];