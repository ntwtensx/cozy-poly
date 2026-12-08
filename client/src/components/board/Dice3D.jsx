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

// มุมหมุนที่ทำให้หน้า 1–6 หันมาด้านหน้าเป๊ะ 100%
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
          className={`w-[7px] h-[7px] rounded-full ${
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

function SingleDie3D({ value, rollTick, isWaiting, index }) {
  const spinRef = useRef({ x: 0, y: 0 });
  const [rot, setRot] = useState(() => FACE_ROTATION[value] || FACE_ROTATION[6]);

  useEffect(() => {
    const base = FACE_ROTATION[value] || FACE_ROTATION[1];
    if (rollTick === 0) {
      setRot(base);
      return;
    }
    // สะสมรอบหมุนเพิ่มทุกครั้งที่ทอยเพื่อให้ลูกเต๋าหมุนติ้วกลางอากาศเสมอ
    spinRef.current.x += 2 + (index === 0 ? 1 : 0);
    spinRef.current.y += 2 + (index === 1 ? 1 : 0);
    setRot({
      rx: base.rx + spinRef.current.x * 360,
      ry: base.ry + spinRef.current.y * 360
    });
  }, [value, rollTick, index]);

  const driftX = index === 0 ? [0, -10, 4, -2, 0] : [0, 10, -4, 2, 0];

  return (
    <div className="relative flex flex-col items-center justify-end h-[74px] w-[58px]">
      {/* วงคลื่นกระทบพื้นตอนลูกเต๋าตกลงเบาะ */}
      {rollTick > 0 && (
        <motion.div
          key={`ring-${rollTick}-${index}`}
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: [0.3, 1.55], opacity: [0, 0.55, 0] }}
          transition={{ duration: 0.45, delay: 0.48, ease: 'easeOut' }}
          className="pointer-events-none absolute bottom-1 w-11 h-4 rounded-full border-2 border-[#D98A4E]/70"
        />
      )}

      {/* เงาใต้ลูกเต๋า (หดเล็กตอนลอยสูง และขยายตอนกระแทกพื้น) */}
      <motion.div
        key={`shadow-${rollTick}-${index}-${isWaiting ? 'w' : 'i'}`}
        animate={
          isWaiting
            ? { scale: [1, 0.78, 1], opacity: [0.32, 0.18, 0.32] }
            : rollTick > 0
              ? {
                  scale: [1, 0.38, 1.16, 0.64, 1.06, 0.88, 1],
                  opacity: [0.34, 0.1, 0.38, 0.18, 0.34, 0.25, 0.34]
                }
              : { scale: 1, opacity: 0.32 }
        }
        transition={
          isWaiting
            ? { duration: 0.35, repeat: Infinity }
            : { duration: 0.92, times: [0, 0.28, 0.54, 0.7, 0.83, 0.92, 1] }
        }
        className="absolute bottom-1 w-11 h-3.5 rounded-full bg-[#4A3828] blur-[3px]"
      />

      {/* ตัวลูกเต๋ากระโดดเด้งขึ้นลง */}
      <motion.div
        key={`jump-${rollTick}-${index}-${isWaiting ? 'w' : 'i'}`}
        animate={
          isWaiting
            ? { y: [0, -14, -4, -12, 0], x: [0, -2, 2, 0] }
            : rollTick > 0
              ? {
                  y: [0, -68, 0, -24, 0, -8, 0],
                  x: driftX
                }
              : { y: 0, x: 0 }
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
        className="dice-scene relative z-10 mb-2"
      >
        <div className="dice-tilt-rig">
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
        </div>
      </motion.div>
    </div>
  );
}

export default function Dice3D({ values = [6, 6], rollTick = 0, isWaiting = false, isDouble = false }) {
  return (
    <div className="relative w-full pt-2 pb-1 flex flex-col items-center">
      {/* ป้ายเบิ้ลเด้งขึ้นมาเมื่อทอยได้แต้มเหมือนกัน */}
      <AnimatePresence>
        {rollTick > 0 && isDouble && !isWaiting && (
          <motion.div
            key={`double-${rollTick}`}
            initial={{ opacity: 0, y: 8, scale: 0.6 }}
            animate={{ opacity: 1, y: -4, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ delay: 0.55, type: 'spring', stiffness: 260, damping: 16 }}
            className="absolute -top-2 z-20 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#E6A24E] to-[#D97742] text-white text-[10px] font-bold shadow-md border border-white"
          >
            ทอยเบิ้ล! คืนเต๋า +1
          </motion.div>
        )}
      </AnimatePresence>

      {/* ถาดรองลูกเต๋าสไตล์กำมะหยี่อุ่น */}
      <div className="relative w-full rounded-2xl bg-gradient-to-b from-[#EFE6D8]/90 to-[#E5D7C3]/95 border border-[#DFD1BC] shadow-inner px-4 pt-1 pb-2 flex items-center justify-center gap-6 overflow-visible">
        <SingleDie3D value={values[0]} rollTick={rollTick} isWaiting={isWaiting} index={0} />
        <SingleDie3D value={values[1]} rollTick={rollTick} isWaiting={isWaiting} index={1} />
      </div>
    </div>
  );
}