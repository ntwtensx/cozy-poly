import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const PIP_MAP = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8]
};

// มุมหมุนให้แต้ม 1-6 หงายขึ้นฟ้า (+Z) บนระนาบพื้นกระดานเป๊ะ 100%
const FACE_ROTATION = {
  1: { rx: 0, ry: 0 },
  2: { rx: -90, ry: 0 },
  3: { rx: 0, ry: -90 },
  4: { rx: 0, ry: 90 },
  5: { rx: 90, ry: 0 },
  6: { rx: 0, ry: 180 }
};

function DieFaceGrid({ value, faceClass }) {
  const pips = PIP_MAP[value] || PIP_MAP[1];
  const isRed = value === 1 || value === 4;
  return (
    <div className={`dice-face ${faceClass}`}>
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`w-[8px] h-[8px] rounded-full ${
            pips.includes(idx)
              ? isRed
                ? 'bg-[#C95240] shadow-[inset_0_1px_1px_rgba(0,0,0,0.3)]'
                : 'bg-[#3B312B] shadow-[inset_0_1px_1px_rgba(0,0,0,0.35)]'
              : 'opacity-0'
          }`}
        />
      ))}
    </div>
  );
}

function FloorDieCube({ value, rollTick, isWaiting, index }) {
  const spinRef = useRef({ x: 0, y: 0 });
  const [rot, setRot] = useState(() => FACE_ROTATION[value] || FACE_ROTATION[6]);
  const [yaw, setYaw] = useState(() => (index === 0 ? -12 : 14));

  useEffect(() => {
    const base = FACE_ROTATION[value] || FACE_ROTATION[1];
    if (rollTick === 0) {
      setRot(base);
      return;
    }
    spinRef.current.x += 2 + (index === 0 ? 1 : 0);
    spinRef.current.y += 2 + (index === 1 ? 1 : 0);
    setRot({
      rx: base.rx + spinRef.current.x * 360,
      ry: base.ry + spinRef.current.y * 360
    });
    // สุ่มมุมเอียงตอนตกพื้นให้ดูเป็นธรรมชาติทุกตา
    setYaw(Math.round((Math.random() - 0.5) * 34));
  }, [value, rollTick, index]);

  const driftX = index === 0 ? [0, -18, 6, -3, 0] : [0, 18, -6, 3, 0];
  const driftY = index === 0 ? [0, -10, 4, -2, 0] : [0, 10, -4, 2, 0];

  return (
    <div
      style={{ transformStyle: 'preserve-3d' }}
      className="relative w-[56px] h-[56px] flex items-center justify-center"
    >
      {/* วงคลื่นกระทบพื้นกระดานตอนลูกเต๋าตกลงมา */}
      {rollTick > 0 && (
        <motion.div
          key={`ring-${rollTick}-${index}`}
          initial={{ scale: 0.45, opacity: 0 }}
          animate={{ scale: [0.45, 1.9], opacity: [0, 0.65, 0] }}
          transition={{ duration: 0.46, delay: 0.48, ease: 'easeOut' }}
          style={{ transform: 'translateZ(1px)' }}
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#D98A4E]/75"
        />
      )}

      {/* เงาลูกเต๋าบนพื้นกระดาน (หดจางตอนลอยสูง ขยายเข้มตอนเด้งกระทบพื้น) */}
      <motion.div
        key={`shadow-${rollTick}-${index}-${isWaiting ? 'w' : 'i'}`}
        animate={
          isWaiting
            ? { scale: [1, 0.72, 1], opacity: [0.36, 0.16, 0.36] }
            : rollTick > 0
              ? {
                  scale: [1, 0.35, 1.22, 0.58, 1.08, 0.85, 1],
                  opacity: [0.38, 0.1, 0.42, 0.18, 0.36, 0.28, 0.38]
                }
              : { scale: 1, opacity: 0.38 }
        }
        transition={
          isWaiting
            ? { duration: 0.35, repeat: Infinity }
            : { duration: 0.92, times: [0, 0.28, 0.54, 0.7, 0.83, 0.92, 1] }
        }
        style={{ transform: 'translate(6px, 8px) translateZ(0px)' }}
        className="pointer-events-none absolute w-[52px] h-[52px] rounded-2xl bg-[#3B2B1E] blur-[7px]"
      />

      {/* ตัวลูกเต๋า 3D กระโดดขึ้นลงตามแนวแกน Z (ลอยเหนือพื้นกระดานจริง!) */}
      <motion.div
        key={`jump-${rollTick}-${index}-${isWaiting ? 'w' : 'i'}`}
        animate={
          isWaiting
            ? { z: [26, 56, 32, 50, 26], x: [0, -3, 3, 0] }
            : rollTick > 0
              ? {
                  z: [26, 138, 26, 66, 26, 40, 26],
                  x: driftX,
                  y: driftY
                }
              : { z: 26, x: 0, y: 0 }
        }
        transition={
          isWaiting
            ? { duration: 0.38, repeat: Infinity }
            : {
                duration: 0.92,
                times: [0, 0.28, 0.54, 0.7, 0.83, 0.92, 1],
                ease: 'easeInOut'
              }
        }
        style={{ transformStyle: 'preserve-3d' }}
        className="relative"
      >
        <motion.div
          animate={{ rotateZ: yaw }}
          transition={{ duration: 0.86, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformStyle: 'preserve-3d' }}
        >
          <motion.div
            animate={{
              rotateX: isWaiting ? rot.rx + 180 : rot.rx,
              rotateY: isWaiting ? rot.ry + 180 : rot.ry
            }}
            transition={
              isWaiting
                ? { duration: 0.35, repeat: Infinity, ease: 'linear' }
                : { duration: 0.86, ease: [0.16, 1, 0.3, 1] }
            }
            className="dice-cube"
          >
            <DieFaceGrid value={1} faceClass="dice-face-1" />
            <DieFaceGrid value={6} faceClass="dice-face-6" />
            <DieFaceGrid value={3} faceClass="dice-face-3" />
            <DieFaceGrid value={4} faceClass="dice-face-4" />
            <DieFaceGrid value={2} faceClass="dice-face-2" />
            <DieFaceGrid value={5} faceClass="dice-face-5" />
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
}

export default function Dice3D({
  values = [6, 6],
  rollTick = 0,
  isWaiting = false,
  isDouble = false,
  isRolling = false,
  currentPlayer,
  rules,
  onRoll,
  onOpenAuth
}) {
  const hasEnergy = (currentPlayer?.rollEnergy || 0) > 0;
  const canRoll = Boolean(currentPlayer) && hasEnergy && !isRolling;
  const isClickable = !currentPlayer || canRoll;

  const handleClick = () => {
    if (!currentPlayer) {
      onOpenAuth();
      return;
    }
    if (canRoll) {
      onRoll();
    }
  };

  return (
    <div
      style={{
        gridRow: '2 / 11',
        gridColumn: '2 / 11',
        transformStyle: 'preserve-3d'
      }}
      className="pointer-events-none relative z-30 flex items-center justify-center"
    >
      {/* หมุนย้อนเฉพาะแกน Z เพื่อจัดลูกเต๋าวางคู่กันแนวนอนแต่ยังแนบพื้น 3D เอียง 48° */}
      <div className="floor-dice-plane relative flex flex-col items-center justify-center">
        {/* ป้ายแจ้งเตือนทอยเบิ้ลลอยเหนือลูกเต๋า */}
        <AnimatePresence>
          {rollTick > 0 && isDouble && !isWaiting && (
            <motion.div
              key={`double-${rollTick}`}
              initial={{ opacity: 0, y: 12, scale: 0.6 }}
              animate={{ opacity: 1, y: -12, scale: 1 }}
              exit={{ opacity: 0, y: -22 }}
              transition={{ delay: 0.55, type: 'spring', stiffness: 260, damping: 16 }}
              style={{ transform: 'translateZ(96px) rotateX(calc(var(--board-tilt-x) * -1))' }}
              className="pointer-events-none absolute -top-10 z-40 px-3 py-1 rounded-full bg-gradient-to-r from-[#E6A24E] to-[#D97742] text-white text-[11px] font-bold shadow-lg border border-white whitespace-nowrap"
            >
              ทอยเบิ้ล! คืนเต๋า +1
            </motion.div>
          )}
        </AnimatePresence>

        {/* พื้นที่คลิกที่ตัวลูกเต๋าโดยตรง */}
        <button
          type="button"
          onClick={handleClick}
          disabled={!isClickable}
          aria-label={currentPlayer ? 'คลิกลูกเต๋าเพื่อทอย' : 'คลิกลูกเต๋าเพื่อเข้าเมือง'}
          className={`floor-dice-btn pointer-events-auto relative px-7 py-6 rounded-full flex items-center justify-center gap-7 focus:outline-none group ${
            isClickable ? 'cursor-pointer' : 'cursor-not-allowed'
          }`}
        >
          {/* แสงวงแหวนอ่อนๆ บนพื้นรอบลูกเต๋า (บอกใบ้ว่าคลิกทอยได้โดยไม่เป็นกรอบการ์ด) */}
          <div
            style={{ transform: 'translateZ(-1px)' }}
            className={`pointer-events-none absolute inset-1 rounded-full transition-all duration-300 ${
              isClickable
                ? 'dice-ready-halo bg-[radial-gradient(circle,rgba(242,193,78,0.28)_0%,rgba(242,193,78,0)_72%)] group-hover:bg-[radial-gradient(circle,rgba(217,138,78,0.42)_0%,rgba(217,138,78,0)_72%)]'
                : 'bg-[radial-gradient(circle,rgba(120,104,88,0.14)_0%,rgba(120,104,88,0)_70%)]'
            }`}
          />

          <FloorDieCube value={values[0]} rollTick={rollTick} isWaiting={isWaiting} index={0} />
          <FloorDieCube value={values[1]} rollTick={rollTick} isWaiting={isWaiting} index={1} />
        </button>

        {/* ข้อความบอกใบ้บางๆ บนพื้นใต้ลูกเต๋า (ไม่มีกรอบการ์ด) */}
        <div
          style={{ transform: 'translateZ(2px)' }}
          className="pointer-events-none mt-1 text-[11px] font-bold tracking-wide text-[#5B4D42]/80 drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)] whitespace-nowrap"
        >
          {!currentPlayer
            ? 'คลิกลูกเต๋าเพื่อเข้าเมือง'
            : isRolling
              ? 'กำลังทอยและเดินหมาก...'
              : hasEnergy
                ? `คลิกลูกเต๋าเพื่อทอย • เหลือ ${currentPlayer.rollEnergy}/${rules?.maxRollEnergy || 10}`
                : 'รอรีเจนลูกเต๋า...'}
        </div>
      </div>
    </div>
  );
}