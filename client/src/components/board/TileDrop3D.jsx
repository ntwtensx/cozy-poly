import React from 'react';
import { motion } from 'framer-motion';

const ITEM_META = {
  banana: {
    emoji: '🍌',
    label: 'ลื่น!',
    ring: 'rgba(234, 179, 8, 0.55)',
    bg: 'linear-gradient(135deg, #FEF08A 0%, #F59E0B 100%)',
    text: '#713F12'
  },
  cat_trap: {
    emoji: '🐈',
    label: 'ดักปล้น',
    ring: 'rgba(234, 88, 12, 0.55)',
    bg: 'linear-gradient(135deg, #FED7AA 0%, #EA580C 100%)',
    text: '#FFFFFF'
  },
  lost_wallet: {
    emoji: '👛',
    label: 'เก็บ!',
    ring: 'rgba(16, 185, 129, 0.6)',
    bg: 'linear-gradient(135deg, #A7F3D0 0%, #10B981 100%)',
    text: '#064E3B'
  },
  cookie_tin: {
    emoji: '🍪',
    label: '×1.25',
    ring: 'rgba(217, 119, 6, 0.6)',
    bg: 'linear-gradient(135deg, #FDE68A 0%, #D97706 100%)',
    text: '#FFFFFF'
  }
};

export default function TileDrop3D({ item, hasBuilding = false }) {
  if (!item || !item.type) return null;
  const meta = ITEM_META[item.type] || ITEM_META.banana;

  const badgeText =
    item.type === 'lost_wallet' && item.amount
      ? `+${Math.round(item.amount / 100) / 10}k`
      : item.type === 'cookie_tin'
        ? '×1.25'
        : meta.label;

  return (
    <div
      style={{
        position: 'absolute',
        left: hasBuilding ? '24%' : '50%',
        top: hasBuilding ? '78%' : '50%',
        transform: 'translate(-50%, -50%) translateZ(14px)',
        transformStyle: 'preserve-3d',
        zIndex: 35
      }}
      className="pointer-events-none"
    >
      {/* วงแสงบอกตำแหน่งไอเทมบนพื้นช่อง */}
      <div
        style={{
          boxShadow: `0 0 12px ${meta.ring}`,
          borderColor: meta.ring,
          transform: 'translate(-50%, -50%) translateZ(-12px)'
        }}
        className="absolute left-1/2 top-1/2 w-7 h-7 rounded-full border-2 animate-ping opacity-45"
      />

      {/* ตัวไอคอน 3D ตั้งตรงลอยขึ้นลงเบาๆ */}
      <div className="billboard-upright flex flex-col items-center">
        <motion.div
          animate={{ y: [0, -5, 0], rotate: item.type === 'banana' ? [-6, 6, -6] : [0, 0, 0] }}
          transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
          className="flex flex-col items-center -translate-y-2"
        >
          <div
            style={{ background: meta.bg }}
            className="w-6 h-6 rounded-full border-[1.5px] border-white shadow-md flex items-center justify-center text-xs leading-none"
          >
            {meta.emoji}
          </div>
          <span
            style={{ background: meta.bg, color: meta.text }}
            className="-mt-1 px-1.5 py-[1px] rounded-full text-[7.5px] font-extrabold border border-white/90 shadow-sm whitespace-nowrap leading-none"
          >
            {badgeText}
          </span>
        </motion.div>
      </div>
    </div>
  );
}