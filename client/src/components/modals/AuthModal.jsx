import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';

const EMOJIS = ['🦊', '🐱', '🐻', '🐰', '🐸', '🦉', '🐼', '🐝'];
const COLORS = [
  '#D98A4E',
  '#2A9D8F',
  '#C46D8A',
  '#5A9A6E',
  '#7E6BC4',
  '#D49A2A',
  '#3B9AB2',
  '#C95B49'
];

export default function AuthModal({ onClose, onSuccess, canClose }) {
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [avatarEmoji, setAvatarEmoji] = useState(EMOJIS[0]);
  const [avatarColor, setAvatarColor] = useState(COLORS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/enter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, pin, avatarEmoji, avatarColor })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'ไม่สามารถเข้าเมืองได้');
        return;
      }
      onSuccess(data.player);
    } catch {
      setError('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={() => canClose && onClose()}
      className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[3px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl bg-[#FFFDF9] border border-white shadow-2xl p-6 relative"
      >
        {canClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-black/5 text-[#7D6C5E]"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-2 text-[#D98A4E] text-xs font-bold">
          <Sparkles className="w-4 h-4" />
          COZY POLY TOWN HALL
        </div>
        <h2 className="text-xl font-bold text-[#3B312B] mt-1">สร้างตัวละคร / เข้าเมือง</h2>
        <p className="text-xs text-[#7D6C5E] mt-1">
          ชื่อใหม่จะสร้างตัวละครทันที ชื่อเดิมใส่ PIN 4 หลักเพื่อเล่นต่อ
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {/* ตัวอย่างตัวหมาก */}
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F7F1E8]">
            <div
              style={{ backgroundColor: avatarColor }}
              className="w-12 h-12 rounded-full flex items-center justify-center text-2xl shadow-md border-2 border-white shrink-0"
            >
              {avatarEmoji}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#3B312B] truncate">
                {username.trim() || 'ชื่อตัวละครของคุณ'}
              </div>
              <div className="text-[11px] text-[#7D6C5E]">
                เริ่มต้นที่จุดสตาร์ท • ทุน 10,000 ฿
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5B4D42] mb-1">ชื่อผู้เล่น</label>
            <input
              type="text"
              maxLength={16}
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="เช่น Nimures, มะลิ"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E5DAC8] text-sm focus:outline-none focus:border-[#D98A4E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5B4D42] mb-1">
              รหัส PIN ตัวเลข 4 หลัก
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              required
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E5DAC8] text-sm tracking-[0.4em] focus:outline-none focus:border-[#D98A4E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5B4D42] mb-1.5">
              เลือกอวตารและสีประจำตัว
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setAvatarEmoji(em)}
                  className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center border transition ${
                    avatarEmoji === em
                      ? 'bg-[#FDECD8] border-[#D98A4E] scale-105'
                      : 'bg-white border-[#EFE7DB] hover:bg-[#FAF5EC]'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAvatarColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-6 h-6 rounded-full transition ${
                    avatarColor === c ? 'ring-2 ring-offset-2 ring-[#3B312B] scale-110' : 'opacity-80 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          {error && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-2xl bg-[#3B312B] hover:bg-[#52443B] text-white text-sm font-bold shadow-md transition active:scale-95 disabled:opacity-60"
          >
            {loading ? 'กำลังเข้าสู่เมือง...' : 'เข้าสู่เมือง Cozy Poly'}
          </button>
        </form>
      </div>
    </div>
  );
}