import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export default function BlackHoleVortex({ vfx }) {
  const isWhite = vfx?.type === 'white_hole';

  return (
    <AnimatePresence>
      {vfx && (
        <motion.div
          key={`vortex-${vfx.id || vfx.type}`}
          initial={{ opacity: 0, scale: 0.25 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.35 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          style={{
            gridRow: '2 / 11',
            gridColumn: '2 / 11',
            transform: 'translateZ(6px)',
            transformStyle: 'preserve-3d'
          }}
          className="pointer-events-none relative z-25 flex items-center justify-center"
        >
          {/* วงแหวนพายุหมุนชั้นนอก */}
          <motion.div
            animate={{ rotateZ: isWhite ? -360 : 360 }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
            style={{
              background: isWhite
                ? 'conic-gradient(from 0deg, rgba(251,191,36,0), rgba(251,191,36,0.72), rgba(56,189,248,0.6), rgba(251,191,36,0))'
                : 'conic-gradient(from 0deg, rgba(109,74,255,0), rgba(139,92,246,0.85), rgba(236,72,153,0.65), rgba(109,74,255,0))'
            }}
            className="w-[240px] h-[240px] sm:w-[290px] sm:h-[290px] rounded-full blur-[2px] flex items-center justify-center shadow-[0_0_60px_rgba(109,74,255,0.45)]"
          >
            {/* แกนกลางหลุมดำ / หลุมขาว */}
            <div
              className={`w-[120px] h-[120px] sm:w-[146px] sm:h-[146px] rounded-full border-4 ${
                isWhite
                  ? 'bg-gradient-to-br from-[#FFFBEB] via-[#FDE68A] to-[#F59E0B] border-white shadow-[0_0_50px_#FBBF24]'
                  : 'bg-[#120826] border-[#C4B5FD] shadow-[inset_0_0_30px_#7C3AED,0_0_45px_#6D28D9]'
              }`}
            />
          </motion.div>

          {/* วงคลื่นแรงโน้มถ่วงขยายออก */}
          <motion.div
            animate={{ scale: [0.7, 1.45], opacity: [0.75, 0] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
            className={`absolute w-[180px] h-[180px] rounded-full border-[3px] ${
              isWhite ? 'border-amber-300' : 'border-violet-400'
            }`}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}