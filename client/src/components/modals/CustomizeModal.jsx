import React, { useState } from 'react';
import { Palette, X } from 'lucide-react';
import GradientPicker from './GradientPicker';

export default function CustomizeModal({ player, onClose, onSaved }) {
  const [avatarEmoji, setAvatarEmoji] = useState(player.avatarEmoji || '🦊');
  const [color1, setColor1] = useState(player.avatarColor || '#D98A4E');
  const [color2, setColor2] = useState(player.avatarColor2 || player.avatarColor || '#E85D75');
  const [angle, setAngle] = useState(typeof player.avatarAngle === 'number' ? player.avatarAngle : 135);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/auth/appearance/${player._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          avatarEmoji,
          avatarColor: color1,
          avatarColor2: color2,
          avatarAngle: angle
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'บันทึกเฉดสีไม่สำเร็จ');
        return;
      }
      onSaved(data.player, data.affectedTiles || []);
      onClose();
    } catch {
      setError('เชื่อมต่อขัดข้อง กรุณาลองใหม่');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[3px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl bg-[#FFFDF9] border border-white shadow-2xl p-5 sm:p-6 relative"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-black/5 text-[#7D6C5E]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5 text-[#D98A4E] text-xs font-bold">
          <Palette className="w-4 h-4" />
          CUSTOM GRADIENT THEME
        </div>
        <h2 className="text-lg font-bold text-[#3B312B] mt-0.5">
          ปรับเฉดไล่สีของ {player.username}
        </h2>
        <p className="text-[11px] text-[#7D6C5E] mt-0.5">
          เมื่อบันทึก บ้านและแลนด์มาร์กทุกหลังของคุณบนกระดานจะเปลี่ยนเฉดสีตามทันที
        </p>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <GradientPicker
            emoji={avatarEmoji}
            color1={color1}
            color2={color2}
            angle={angle}
            previewName={player.username}
            onChangeEmoji={setAvatarEmoji}
            onChangeColor1={setColor1}
            onChangeColor2={setColor2}
            onChangeAngle={setAngle}
          />

          {error && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-2xl bg-[#3B312B] hover:bg-[#52443B] text-white text-sm font-bold shadow-md transition active:scale-95 disabled:opacity-60"
          >
            {saving ? 'กำลังทาสีเมืองของคุณ...' : 'บันทึกเฉดสีและอัปเดตทั้งกระดาน'}
          </button>
        </form>
      </div>
    </div>
  );
}