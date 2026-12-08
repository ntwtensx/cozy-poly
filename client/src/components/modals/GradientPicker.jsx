import React from 'react';
import { ArrowLeftRight, Crown, Home, Shuffle } from 'lucide-react';
import {
  AVATAR_EMOJIS,
  GRADIENT_PRESETS,
  buildGradient,
  randomHexColor
} from '../../utils/colorTheme';

export default function GradientPicker({
  emoji,
  color1,
  color2,
  angle,
  previewName,
  onChangeEmoji,
  onChangeColor1,
  onChangeColor2,
  onChangeAngle
}) {
  const gradient = buildGradient(color1, color2, angle);

  const handleSwap = () => {
    const tmp = color1;
    onChangeColor1(color2);
    onChangeColor2(tmp);
  };

  const handleRandom = () => {
    onChangeColor1(randomHexColor());
    onChangeColor2(randomHexColor());
    onChangeAngle(Math.floor(Math.random() * 12) * 30);
  };

  return (
    <div className="space-y-3">
      {/* พรีวิวสด: ตัวหมาก + หลังคาบ้าน + หอคอยแลนด์มาร์กตามเฉดสีที่เลือก */}
      <div className="p-3 rounded-2xl bg-[#F7F1E8] border border-[#EDE3D4] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            style={{ background: gradient }}
            className="w-11 h-11 rounded-full flex items-center justify-center text-2xl shadow-md border-2 border-white shrink-0"
          >
            {emoji}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#3B312B] truncate">
              {previewName || 'ชื่อตัวละครของคุณ'}
            </div>
            <div className="text-[10px] text-[#7D6C5E]">
              เฉดสีนี้จะใช้กับตัวหมาก บ้าน และแลนด์มาร์ก
            </div>
          </div>
        </div>

        {/* ตัวอย่างบ้านและแลนด์มาร์กจิ๋ว */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            style={{ background: gradient }}
            title="ตัวอย่างสีบ้านของคุณ"
            className="w-8 h-8 rounded-xl text-white flex items-center justify-center shadow-sm border border-white"
          >
            <Home className="w-4 h-4 drop-shadow-sm" />
          </div>
          <div
            style={{ background: gradient }}
            title="ตัวอย่างสีแลนด์มาร์กของคุณ"
            className="w-8 h-8 rounded-xl text-white flex items-center justify-center shadow-sm border border-white"
          >
            <Crown className="w-4 h-4 drop-shadow-sm" />
          </div>
        </div>
      </div>

      {/* เลือกอวตาร */}
      <div>
        <div className="text-[11px] font-semibold text-[#5B4D42] mb-1.5">เลือกอวตาร</div>
        <div className="grid grid-cols-6 gap-1.5">
          {AVATAR_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => onChangeEmoji(em)}
              className={`h-8 rounded-xl text-base flex items-center justify-center border transition ${
                emoji === em
                  ? 'bg-[#FDECD8] border-[#D98A4E] scale-105 shadow-xs'
                  : 'bg-white border-[#EFE7DB] hover:bg-[#FAF5EC]'
              }`}
            >
              {em}
            </button>
          ))}
        </div>
      </div>

      {/* เลือกไล่สีอิสระ (Color 1 -> Color 2 + องศา) */}
      <div className="p-3 rounded-2xl bg-white border border-[#ECE2D3] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-[#3B312B]">ออกแบบเฉดไล่สีอิสระ</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleSwap}
              title="สลับสีหน้า-หลัง"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F7F1E8] hover:bg-[#EFE5D6] text-[10px] font-semibold text-[#5B4D42]"
            >
              <ArrowLeftRight className="w-3 h-3" />
              สลับ
            </button>
            <button
              type="button"
              onClick={handleRandom}
              title="สุ่มเฉดสีใหม่"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F7F1E8] hover:bg-[#EFE5D6] text-[10px] font-semibold text-[#5B4D42]"
            >
              <Shuffle className="w-3 h-3" />
              สุ่ม
            </button>
          </div>
        </div>

        {/* แถบสีไล่เฉดขนาดเต็ม */}
        <div
          style={{ background: gradient }}
          className="w-full h-5 rounded-full border-2 border-white shadow-inner"
        />

        {/* ช่องจิ้มสีอิสระ 2 สี */}
        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#FAF6F0] border border-[#EDE3D4] cursor-pointer">
            <input
              type="color"
              value={color1}
              onChange={(e) => onChangeColor1(e.target.value)}
              className="w-6 h-6 rounded-md border-0 bg-transparent cursor-pointer p-0"
            />
            <div className="leading-tight">
              <div className="text-[9px] text-[#8C7A6B]">สีเริ่มต้น</div>
              <div className="text-[11px] font-mono font-bold text-[#3B312B] uppercase">{color1}</div>
            </div>
          </label>

          <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#FAF6F0] border border-[#EDE3D4] cursor-pointer">
            <input
              type="color"
              value={color2}
              onChange={(e) => onChangeColor2(e.target.value)}
              className="w-6 h-6 rounded-md border-0 bg-transparent cursor-pointer p-0"
            />
            <div className="leading-tight">
              <div className="text-[9px] text-[#8C7A6B]">สีปลายทาง</div>
              <div className="text-[11px] font-mono font-bold text-[#3B312B] uppercase">{color2}</div>
            </div>
          </label>
        </div>

        {/* แถบเลื่อนองศาไล่สี */}
        <div>
          <div className="flex items-center justify-between text-[10px] text-[#7D6C5E] mb-0.5">
            <span>ทิศทางองศาไล่สี</span>
            <span className="font-bold text-[#3B312B]">{angle}°</span>
          </div>
          <input
            type="range"
            min="0"
            max="360"
            step="5"
            value={angle}
            onChange={(e) => onChangeAngle(Number(e.target.value))}
            className="w-full accent-[#D98A4E] h-1.5 cursor-pointer"
          />
        </div>

        {/* เฉดแนะนำแบบกดเลือกไว */}
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {GRADIENT_PRESETS.map((p) => {
            const g = buildGradient(p.c1, p.c2, p.angle);
            const active = color1.toLowerCase() === p.c1.toLowerCase() && color2.toLowerCase() === p.c2.toLowerCase();
            return (
              <button
                key={p.name}
                type="button"
                title={p.name}
                onClick={() => {
                  onChangeColor1(p.c1);
                  onChangeColor2(p.c2);
                  onChangeAngle(p.angle);
                }}
                style={{ background: g }}
                className={`w-6 h-6 rounded-full border-2 border-white shadow-sm transition ${
                  active ? 'ring-2 ring-[#3B312B] scale-110' : 'hover:scale-110'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}