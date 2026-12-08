import React from 'react';
import { motion } from 'framer-motion';
import {
  Coins,
  Crown,
  Flame,
  Gavel,
  Gift,
  Home,
  Orbit,
  Shield,
  Sparkles,
  X
} from 'lucide-react';

function EventIcon({ kind }) {
  if (kind === 'black_hole' || kind === 'white_hole') return <Orbit className="w-7 h-7" />;
  if (kind?.startsWith('court_shield')) return <Shield className="w-7 h-7" />;
  if (kind?.startsWith('court_')) return <Gavel className="w-7 h-7" />;
  if (kind === 'trap_banana' || kind === 'trap_place') return <Flame className="w-7 h-7" />;
  if (kind === 'fate' || kind === 'property_mayhem') return <Sparkles className="w-7 h-7" />;
  if (kind === 'landmark_gift' || kind === 'corner_jackpot' || kind === 'drop_item') return <Gift className="w-7 h-7" />;
  if (kind?.startsWith('landmark_')) return <Crown className="w-7 h-7" />;
  if (kind?.startsWith('house_')) return <Home className="w-7 h-7" />;
  return <Coins className="w-7 h-7" />;
}

const STEP_TONE = {
  win: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  miracle: 'bg-violet-50 border-violet-200 text-violet-800',
  tax: 'bg-amber-50 border-amber-200 text-amber-800',
  divide: 'bg-rose-50 border-rose-200 text-rose-800',
  zero: 'bg-[#F7F1E8] border-[#EAE0D2] text-[#5B4D42]'
};

export default function EventModal({ card, onClose }) {
  if (!card) return null;

  const isCourt = card.kind?.startsWith('court_');
  const isFate = card.kind === 'fate' || card.kind === 'black_hole' || card.kind === 'white_hole' || card.kind === 'property_mayhem';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[3px] flex items-center justify-center p-4"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={
          isFate
            ? { opacity: 0, rotateY: 85, scale: 0.86 }
            : isCourt
              ? { opacity: 0, scale: 1.16, y: -16 }
              : { opacity: 0, scale: 0.9, y: 18 }
        }
        animate={{ opacity: 1, rotateY: 0, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 12 }}
        transition={{ type: 'spring', stiffness: 210, damping: 18 }}
        className="w-full max-w-md rounded-[28px] bg-[#FFFDF9] border-2 border-white shadow-[0_24px_60px_rgba(59,49,43,0.3)] overflow-hidden relative"
      >
        {/* ส่วนหัวการ์ด */}
        <div
          style={{ background: `linear-gradient(135deg, ${card.soft || '#FDECD8'} 0%, #FFFFFF 100%)` }}
          className="px-6 pt-5 pb-4 text-center relative border-b border-[#EFE7DB]"
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3.5 right-3.5 p-1.5 rounded-full hover:bg-black/5 text-[#7D6C5E]"
          >
            <X className="w-4 h-4" />
          </button>

          <span
            style={{ backgroundColor: '#FFFFFF', color: card.accent || '#3B312B' }}
            className="inline-block px-3 py-1 rounded-full text-[11px] font-bold shadow-sm border border-white"
          >
            {card.badge}
          </span>

          <motion.div
            initial={{ scale: 0.6, rotate: isCourt ? -28 : 0 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.08, type: 'spring', stiffness: 280, damping: 14 }}
            style={{ backgroundColor: card.accent || '#D98A4E' }}
            className="w-14 h-14 mx-auto mt-3 rounded-2xl text-white flex items-center justify-center shadow-lg border-2 border-white"
          >
            <EventIcon kind={card.kind} />
          </motion.div>

          <h3 className="text-lg font-bold text-[#3B312B] mt-2.5 leading-snug">
            {card.title}
          </h3>
          {card.subtitle && (
            <p className="text-xs font-semibold text-[#7D6C5E] mt-0.5">
              {card.subtitle}
            </p>
          )}
        </div>

        {/* เนื้อหา + กล่อง 3 จังหวะ + กล่อง Combo พ่วง */}
        <div className="px-5 py-4 text-center space-y-3.5">
          {/* กล่องเล่าเรื่อง 3 จังหวะ (Steps) */}
          {Array.isArray(card.steps) && card.steps.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {card.steps.map(([emoji, label, sub, tone], idx) => (
                <div
                  key={idx}
                  className={`p-2 rounded-2xl border text-center flex flex-col items-center justify-center ${
                    STEP_TONE[tone] || STEP_TONE.zero
                  }`}
                >
                  <span className="text-lg leading-none">{emoji}</span>
                  <div className="text-[11px] font-bold mt-1 leading-tight">{label}</div>
                  {sub && <div className="text-[9px] opacity-80 mt-0.5 leading-tight">{sub}</div>}
                </div>
              ))}
            </div>
          )}

          <p className="text-xs sm:text-[13px] text-[#5B4D42] leading-relaxed">
            {card.description}
          </p>

          {card.pills?.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {card.pills.map((pill, idx) => (
                <span
                  key={idx}
                  style={{
                    backgroundColor: card.soft || '#F7F1E8',
                    color: card.accent || '#3B312B'
                  }}
                  className="px-3 py-1 rounded-full text-[11px] font-bold border border-white shadow-sm"
                >
                  {pill}
                </span>
              ))}
            </div>
          )}

          {/* กล่องอีเวนต์ป่วนพ่วง (จบในการ์ดเดียว ไม่ต้องปิด 2 รอบ!) */}
          {card.comboSection && (
            <div
              style={{
                backgroundColor: card.comboSection.soft || '#F7F1E8',
                borderColor: card.comboSection.accent || '#D98A4E'
              }}
              className="p-3 rounded-2xl border-l-4 text-left flex items-start gap-2.5 shadow-xs"
            >
              <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center text-lg shadow-xs shrink-0">
                {card.comboSection.icon || '✨'}
              </div>
              <div className="min-w-0">
                <div
                  style={{ color: card.comboSection.accent || '#3B312B' }}
                  className="text-[10px] font-extrabold uppercase tracking-wide"
                >
                  {card.comboSection.badge}
                </div>
                <div className="text-xs font-bold text-[#3B312B] mt-0.5">
                  {card.comboSection.title}
                </div>
                <div className="text-[11px] text-[#5B4D42] mt-0.5 leading-snug">
                  {card.comboSection.description}
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-2xl bg-[#3B312B] hover:bg-[#52443B] text-white text-sm font-bold shadow-md transition active:scale-95"
          >
            รับทราบ • ลุยต่อ!
          </button>
        </div>
      </motion.div>
    </div>
  );
}