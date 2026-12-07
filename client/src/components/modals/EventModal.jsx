import React from 'react';
import { motion } from 'framer-motion';
import {
  Coins,
  Crown,
  Gavel,
  Gift,
  Home,
  Shield,
  Sparkles,
  X
} from 'lucide-react';

function EventIcon({ kind }) {
  if (kind?.startsWith('court_shield')) return <Shield className="w-7 h-7" />;
  if (kind?.startsWith('court_')) return <Gavel className="w-7 h-7" />;
  if (kind === 'fate') return <Sparkles className="w-7 h-7" />;
  if (kind === 'landmark_gift' || kind === 'corner_jackpot') return <Gift className="w-7 h-7" />;
  if (kind?.startsWith('landmark_')) return <Crown className="w-7 h-7" />;
  if (kind?.startsWith('house_')) return <Home className="w-7 h-7" />;
  return <Coins className="w-7 h-7" />;
}

export default function EventModal({ card, onClose }) {
  if (!card) return null;

  const isCourt = card.kind?.startsWith('court_');
  const isFate = card.kind === 'fate';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[3px] flex items-center justify-center p-4"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={
          isFate
            ? { opacity: 0, rotateY: 95, scale: 0.85 }
            : isCourt
              ? { opacity: 0, scale: 1.18, y: -18 }
              : { opacity: 0, scale: 0.9, y: 18 }
        }
        animate={{ opacity: 1, rotateY: 0, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 12 }}
        transition={{ type: 'spring', stiffness: 210, damping: 18 }}
        className="w-full max-w-sm rounded-[28px] bg-[#FFFDF9] border-2 border-white shadow-[0_24px_60px_rgba(59,49,43,0.28)] overflow-hidden relative"
      >
        {/* แถบสีด้านบน */}
        <div
          style={{ background: `linear-gradient(135deg, ${card.soft || '#FDECD8'} 0%, #FFFFFF 100%)` }}
          className="px-6 pt-6 pb-5 text-center relative border-b border-[#EFE7DB]"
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
            className="w-16 h-16 mx-auto mt-3.5 rounded-2xl text-white flex items-center justify-center shadow-lg border-2 border-white"
          >
            <EventIcon kind={card.kind} />
          </motion.div>

          <h3 className="text-lg font-bold text-[#3B312B] mt-3 leading-snug">
            {card.title}
          </h3>
          {card.subtitle && (
            <p className="text-xs font-semibold text-[#7D6C5E] mt-0.5">
              {card.subtitle}
            </p>
          )}
        </div>

        {/* รายละเอียด + แท็กผลลัพธ์ */}
        <div className="px-6 py-5 text-center">
          <p className="text-xs sm:text-sm text-[#5B4D42] leading-relaxed">
            {card.description}
          </p>

          {card.pills?.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {card.pills.map((pill, idx) => (
                <span
                  key={idx}
                  style={{
                    backgroundColor: card.soft || '#F7F1E8',
                    color: card.accent || '#3B312B'
                  }}
                  className="px-3 py-1 rounded-full text-xs font-bold border border-white shadow-sm"
                >
                  {pill}
                </span>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="mt-5 w-full py-2.5 rounded-2xl bg-[#3B312B] hover:bg-[#52443B] text-white text-sm font-bold shadow-md transition active:scale-95"
          >
            รับทราบ • ลุยต่อ!
          </button>
        </div>
      </motion.div>
    </div>
  );
}