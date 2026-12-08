import React from 'react';
import { motion } from 'framer-motion';
import { Crown } from 'lucide-react';

// กล่อง 3D แท้ (Top + ผนังซ้ายหน้า +Y + ผนังขวาหน้า +X) ตั้งขึ้นตามแกน +Z บนพื้นช่อง
function Prism3D({
  w,
  d,
  h,
  zBase = 0,
  topBg,
  leftWallBg,
  rightWallBg,
  borderColor = 'rgba(255,255,255,0.65)',
  leftContent = null,
  rightContent = null,
  topContent = null,
  topFilter,
  leftFilter,
  rightFilter
}) {
  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        transformStyle: 'preserve-3d'
      }}
    >
      {/* หน้าบนสุด (หลังคา / ดาดฟ้า) */}
      <div
        style={{
          position: 'absolute',
          width: `${w}px`,
          height: `${d}px`,
          marginLeft: `${-w / 2}px`,
          marginTop: `${-d / 2}px`,
          background: topBg,
          border: `1px solid ${borderColor}`,
          borderRadius: '3px',
          filter: topFilter,
          transform: `translateZ(${zBase + h}px)`,
          boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.55)'
        }}
        className="flex items-center justify-center"
      >
        {topContent}
      </div>

      {/* ผนังด้าน +Y (หันเฉียงลงซ้าย รับแสงอุ่น) */}
      <div
        style={{
          position: 'absolute',
          width: `${w}px`,
          height: `${h}px`,
          marginLeft: `${-w / 2}px`,
          marginTop: `${-h / 2}px`,
          background: leftWallBg,
          border: `1px solid ${borderColor}`,
          borderRadius: '1px',
          filter: leftFilter,
          transform: `translateY(${d / 2}px) translateZ(${zBase + h / 2}px) rotateX(-90deg)`
        }}
        className="overflow-hidden flex flex-col items-center justify-around px-0.5 py-0.5"
      >
        {leftContent}
      </div>

      {/* ผนังด้าน +X (หันเฉียงลงขวา ใส่เงาเล็กน้อยให้ดูมีมิติ 3D) */}
      <div
        style={{
          position: 'absolute',
          width: `${d}px`,
          height: `${h}px`,
          marginLeft: `${-d / 2}px`,
          marginTop: `${-h / 2}px`,
          background: rightWallBg,
          border: `1px solid ${borderColor}`,
          borderRadius: '1px',
          filter: rightFilter,
          transform: `translateX(${w / 2}px) translateZ(${zBase + h / 2}px) rotateZ(-90deg) rotateX(-90deg)`
        }}
        className="overflow-hidden flex flex-col items-center justify-around px-0.5 py-0.5"
      >
        {rightContent}
      </div>
    </div>
  );
}

// หน้าต่างไฟอุ่นสำหรับบ้านและแลนด์มาร์ก
function WarmWindows({ rows = 1, cols = 2, hasDoor = false, isLandmark = false }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-between py-[1px]">
      <div className="flex flex-col items-center justify-center gap-[2px] flex-1 w-full">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex items-center justify-center gap-[3px]">
            {Array.from({ length: cols }).map((__, c) => (
              <span
                key={c}
                className={
                  isLandmark
                    ? 'w-[4px] h-[5px] rounded-t-full bg-[#FFE89E] shadow-[0_0_4px_#FFD166] border border-[#C6922C]/40'
                    : 'w-[4px] h-[4px] rounded-[1px] bg-[#FFE8A3] shadow-[0_0_3px_#F6BD60] border border-[#9E7748]/30'
                }
              />
            ))}
          </div>
        ))}
      </div>
      {hasDoor && (
        <span className="w-[5px] h-[6px] rounded-t-full bg-[#6E4932] border-t border-x border-[#4A2E1E]/60 shrink-0" />
      )}
    </div>
  );
}

export function getBuildingHeightPx(type, tier) {
  if (!tier || tier <= 0) return 0;
  if (type === 'landmark') {
    const heights = [0, 15, 25, 35, 45, 56];
    return heights[Math.min(5, tier)] || 15;
  }
  const houseHeights = [0, 16, 25, 34];
  return houseHeights[Math.min(3, tier)] || 16;
}

export default function TileBuilding3D({
  type,
  tier = 0,
  ownerColor = '#D98A4E',
  ownerEmoji = '🏠',
  ownerName = ''
}) {
  if (!tier || tier <= 0) return null;

  const isLandmark = type === 'landmark';
  const totalHeight = getBuildingHeightPx(type, tier);

  // เฉดผนังครีมอุ่น (ด้าน +X เข้มกว่าเล็กน้อยให้เกิดแสง-เงา 3D ชัดเจน)
  const wallLight = isLandmark
    ? 'linear-gradient(180deg, #FFFDF7 0%, #F5EBD8 100%)'
    : 'linear-gradient(180deg, #FFFDF9 0%, #F7EFE2 100%)';
  const wallShade = isLandmark
    ? 'linear-gradient(180deg, #EFE3CE 0%, #DFCEB1 100%)'
    : 'linear-gradient(180deg, #EFE5D6 0%, #E1D2BC 100%)';

  return (
    <motion.div
      key={`${type}-${tier}-${ownerColor}`}
      initial={{ scale: 0.35, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 280, damping: 16 }}
      style={{
        position: 'absolute',
        inset: 0,
        transformStyle: 'preserve-3d',
        pointerEvents: 'none'
      }}
      className="building-scale-root"
    >
      {/* เงาอาคารทอดลงพื้นช่อง */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: isLandmark ? '34px' : '28px',
          height: isLandmark ? '34px' : '28px',
          marginLeft: isLandmark ? '-15px' : '-12px',
          marginTop: isLandmark ? '-15px' : '-12px',
          background: 'rgba(56, 38, 22, 0.34)',
          borderRadius: '6px',
          filter: 'blur(4px)',
          transform: 'translate(4px, 4px) translateZ(0.5px)'
        }}
      />

      {/* ==========================================
          บ้านพักอาศัย 3 ขั้น (Cozy House Tiers 1–3)
      ========================================== */}
      {!isLandmark && (
        <>
          {tier === 1 && (
            <>
              {/* ตัวบ้านชั้น 1 */}
              <Prism3D
                w={22}
                d={22}
                h={12}
                zBase={0}
                topBg={wallLight}
                leftWallBg={wallLight}
                rightWallBg={wallShade}
                leftContent={<WarmWindows rows={1} cols={2} hasDoor />}
                rightContent={<WarmWindows rows={1} cols={2} />}
              />
              {/* หลังคาสีประจำตัวเจ้าของ */}
              <Prism3D
                w={26}
                d={26}
                h={4}
                zBase={12}
                topBg={ownerColor}
                leftWallBg={ownerColor}
                rightWallBg={ownerColor}
                leftFilter="brightness(0.92)"
                rightFilter="brightness(0.78)"
                borderColor="rgba(255,255,255,0.5)"
              />
            </>
          )}

          {tier === 2 && (
            <>
              {/* ตัวบ้านทาวน์เฮาส์ 2 ชั้น */}
              <Prism3D
                w={24}
                d={24}
                h={20}
                zBase={0}
                topBg={wallLight}
                leftWallBg={wallLight}
                rightWallBg={wallShade}
                leftContent={<WarmWindows rows={2} cols={2} hasDoor />}
                rightContent={<WarmWindows rows={2} cols={2} />}
              />
              {/* แถบกันสาดสีเจ้าของตรงชั้นกลาง */}
              <Prism3D
                w={26}
                d={26}
                h={2.5}
                zBase={10}
                topBg={ownerColor}
                leftWallBg={ownerColor}
                rightWallBg={ownerColor}
                leftFilter="brightness(0.92)"
                rightFilter="brightness(0.78)"
                borderColor="rgba(255,255,255,0.35)"
              />
              {/* หลังคา 2 ชั้น */}
              <Prism3D
                w={28}
                d={28}
                h={4.5}
                zBase={20}
                topBg={ownerColor}
                leftWallBg={ownerColor}
                rightWallBg={ownerColor}
                leftFilter="brightness(0.92)"
                rightFilter="brightness(0.78)"
                borderColor="rgba(255,255,255,0.55)"
              />
            </>
          )}

          {tier >= 3 && (
            <>
              {/* ฐานวิลล่ากว้าง */}
              <Prism3D
                w={28}
                d={28}
                h={16}
                zBase={0}
                topBg={ownerColor}
                leftWallBg={wallLight}
                rightWallBg={wallShade}
                leftContent={<WarmWindows rows={2} cols={3} hasDoor />}
                rightContent={<WarmWindows rows={2} cols={2} />}
              />
              {/* ขอบดาดฟ้าสีเจ้าของ */}
              <Prism3D
                w={31}
                d={31}
                h={3}
                zBase={16}
                topBg={ownerColor}
                leftWallBg={ownerColor}
                rightWallBg={ownerColor}
                leftFilter="brightness(0.92)"
                rightFilter="brightness(0.78)"
                borderColor="rgba(255,255,255,0.6)"
              />
              {/* ชั้นเพนท์เฮาส์ด้านบน */}
              <Prism3D
                w={18}
                d={18}
                h={11}
                zBase={19}
                topBg={wallLight}
                leftWallBg={wallLight}
                rightWallBg={wallShade}
                leftContent={<WarmWindows rows={1} cols={2} />}
                rightContent={<WarmWindows rows={1} cols={2} />}
              />
              {/* หลังคายอดวิลล่าสีเจ้าของ + ขอบทอง */}
              <Prism3D
                w={21}
                d={21}
                h={4}
                zBase={30}
                topBg={ownerColor}
                leftWallBg={ownerColor}
                rightWallBg={ownerColor}
                leftFilter="brightness(0.94)"
                rightFilter="brightness(0.8)"
                borderColor="#F5D06B"
              />
            </>
          )}
        </>
      )}

      {/* ==========================================
          แลนด์มาร์กประจำถิ่น 5 ขั้น (Monumental Stepped Tower 1–5)
      ========================================== */}
      {isLandmark && (
        <>
          {/* ขั้นที่ 1: ฐานวิหารกว้าง */}
          <Prism3D
            w={31}
            d={31}
            h={11}
            zBase={0}
            topBg={wallLight}
            leftWallBg={wallLight}
            rightWallBg={wallShade}
            borderColor="#E6C98B"
            leftContent={<WarmWindows rows={1} cols={3} hasDoor isLandmark />}
            rightContent={<WarmWindows rows={1} cols={3} isLandmark />}
          />
          <Prism3D
            w={34}
            d={34}
            h={3.5}
            zBase={11}
            topBg={ownerColor}
            leftWallBg={ownerColor}
            rightWallBg={ownerColor}
            leftFilter="brightness(0.92)"
            rightFilter="brightness(0.78)"
            borderColor="#F5D06B"
          />

          {/* ขั้นที่ 2: ชั้นกลางประดับหน้าต่างโค้ง */}
          {tier >= 2 && (
            <>
              <Prism3D
                w={25}
                d={25}
                h={8}
                zBase={14.5}
                topBg={wallLight}
                leftWallBg={wallLight}
                rightWallBg={wallShade}
                borderColor="#E6C98B"
                leftContent={<WarmWindows rows={1} cols={2} isLandmark />}
                rightContent={<WarmWindows rows={1} cols={2} isLandmark />}
              />
              <Prism3D
                w={27}
                d={27}
                h={2.5}
                zBase={22.5}
                topBg={ownerColor}
                leftWallBg={ownerColor}
                rightWallBg={ownerColor}
                leftFilter="brightness(0.92)"
                rightFilter="brightness(0.78)"
                borderColor="#F5D06B"
              />
            </>
          )}

          {/* ขั้นที่ 3: หอชั้นสาม */}
          {tier >= 3 && (
            <>
              <Prism3D
                w={19}
                d={19}
                h={8}
                zBase={25}
                topBg={wallLight}
                leftWallBg={wallLight}
                rightWallBg={wallShade}
                borderColor="#E6C98B"
                leftContent={<WarmWindows rows={1} cols={2} isLandmark />}
                rightContent={<WarmWindows rows={1} cols={2} isLandmark />}
              />
              <Prism3D
                w={21}
                d={21}
                h={2.5}
                zBase={33}
                topBg={ownerColor}
                leftWallBg={ownerColor}
                rightWallBg={ownerColor}
                leftFilter="brightness(0.92)"
                rightFilter="brightness(0.78)"
                borderColor="#F5D06B"
              />
            </>
          )}

          {/* ขั้นที่ 4: หอโคมไฟ */}
          {tier >= 4 && (
            <>
              <Prism3D
                w={14}
                d={14}
                h={8}
                zBase={35.5}
                topBg="#F7D560"
                leftWallBg={ownerColor}
                rightWallBg={ownerColor}
                leftFilter="brightness(0.96)"
                rightFilter="brightness(0.82)"
                borderColor="#F5D06B"
                leftContent={<WarmWindows rows={1} cols={1} isLandmark />}
                rightContent={<WarmWindows rows={1} cols={1} isLandmark />}
              />
              <Prism3D
                w={16}
                d={16}
                h={2}
                zBase={43.5}
                topBg="#F2C14E"
                leftWallBg="#E0A932"
                rightWallBg="#C28B1E"
                borderColor="#FFF3C4"
              />
            </>
          )}

          {/* ขั้นที่ 5: ยอดหอคอยทองคำ + มงกุฎลอยหมุนเหนือยอด */}
          {tier >= 5 && (
            <>
              <Prism3D
                w={9}
                d={9}
                h={9.5}
                zBase={45.5}
                topBg="#FFF3B0"
                leftWallBg="linear-gradient(180deg, #FFE082 0%, #D99B26 100%)"
                rightWallBg="linear-gradient(180deg, #E6B53E 0%, #B07916 100%)"
                borderColor="#FFF8DC"
              />
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  transform: 'translate(-50%, -50%) translateZ(66px)',
                  transformStyle: 'preserve-3d'
                }}
              >
                <div className="billboard-upright">
                  <motion.div
                    animate={{ y: [0, -4, 0] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-6 h-6 rounded-full bg-gradient-to-br from-[#FFE07D] to-[#D4921D] text-white flex items-center justify-center shadow-[0_0_12px_rgba(242,193,78,0.85)] border border-white"
                  >
                    <Crown className="w-3.5 h-3.5" />
                  </motion.div>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* ป้ายธงเจ้าของ + ระดับขั้นลอยตั้งตรงเหนือหลังคา (เห็นชัดทันทีทั้งกระดาน) */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: `translate(-50%, -50%) translateZ(${totalHeight + (isLandmark && tier >= 5 ? 24 : 11)}px)`,
          transformStyle: 'preserve-3d'
        }}
      >
        <div className="billboard-upright flex items-center gap-0.5 px-1.5 py-[1px] rounded-full shadow-md border border-white whitespace-nowrap"
          style={{ backgroundColor: ownerColor }}
          title={`${ownerName} • ขั้น ${tier}`}
        >
          <span className="text-[9px] leading-none">{ownerEmoji}</span>
          <span className="text-[8px] font-extrabold text-white leading-none drop-shadow-sm">
            {isLandmark ? `★${tier}` : `L${tier}`}
          </span>
        </div>
      </div>
    </motion.div>
  );
}