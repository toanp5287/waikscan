export type WalkMascotMood = 'welcome' | 'sweat' | 'fire' | 'sad';

export interface WalkMascotProps {
  mood: WalkMascotMood;
  size?: number;
  speechBubble?: string;
  bubblePosition?: 'top' | 'right';
  className?: string;
}

const BODY_ANIMATION_BY_MOOD: Record<WalkMascotMood, string> = {
  welcome: 'animate-mascot-bounce',
  sweat: 'animate-mascot-wobble',
  fire: 'animate-mascot-celebrate',
  sad: 'animate-mascot-sad',
};

export function WalkMascot({
  mood,
  size = 96,
  speechBubble,
  bubblePosition = 'top',
  className = '',
}: WalkMascotProps) {
  const isFire = mood === 'fire';
  const isSweat = mood === 'sweat';
  const isSad = mood === 'sad';
  const isWelcome = mood === 'welcome';

  const containerLayout =
    bubblePosition === 'right'
      ? 'inline-flex flex-row items-center gap-3'
      : 'inline-flex flex-col items-center gap-2.5';

  return (
    <div className={`${containerLayout} select-none ${className}`}>
      {speechBubble && bubblePosition === 'top' && (
        <div className="animate-mascot-pop relative max-w-[280px] rounded-2xl px-3.5 py-2 bg-white/[0.09] border border-emerald-accent/35 backdrop-blur-xl text-center shadow-lg shadow-black/30">
          <p className="text-[13px] font-medium leading-snug text-white">
            {speechBubble}
          </p>
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 bg-[#152229] border-r border-b border-emerald-accent/35"
          />
        </div>
      )}

      <div
        className={`relative shrink-0 transform-gpu ${BODY_ANIMATION_BY_MOOD[mood]}`}
        style={{ width: size, height: size }}
      >
        <svg
          viewBox="0 0 120 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full overflow-visible"
          role="img"
          aria-label={`Linh vật Walky ở trạng thái ${mood}`}
        >
          {/* Hào quang rực lửa phía sau khi giữ chuỗi thành công */}
          {isFire && (
            <g className="animate-mascot-fire">
              <path
                d="M60 4C74 18 96 24 98 52C100 76 84 98 60 100C36 98 20 76 22 52C24 24 46 18 60 4Z"
                fill="url(#walky-fire-aura)"
                opacity="0.42"
              />
              <path
                d="M26 30L30 22L34 30L26 30Z"
                fill="#fb923c"
                opacity="0.9"
              />
              <path
                d="M90 28L94 19L98 28L90 28Z"
                fill="#facc15"
                opacity="0.9"
              />
            </g>
          )}

          {/* Bóng đổ dưới chân */}
          <ellipse
            cx="60"
            cy="112"
            rx={isFire ? 24 : 30}
            ry="5"
            fill="#000000"
            opacity="0.35"
          />

          {/* Đuôi báo đốm cong năng động */}
          <path
            d="M88 88C102 86 108 74 103 63"
            stroke="#f59e0b"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <circle cx="103" cy="63" r="4" fill="#10b981" />

          {/* Tai trái & phải (cụp xuống nhẹ khi buồn) */}
          <g
            style={{
              transform: isSad ? 'translateY(4px) rotate(-10deg)' : undefined,
              transformOrigin: '36px 34px',
            }}
          >
            <path
              d="M26 42C22 24 32 16 44 26L46 40Z"
              fill="#f59e0b"
              stroke="#0b1116"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M30 37C28 27 34 23 40 29Z" fill="#fde68a" />
          </g>
          <g
            style={{
              transform: isSad ? 'translateY(4px) rotate(10deg)' : undefined,
              transformOrigin: '84px 34px',
            }}
          >
            <path
              d="M94 42C98 24 88 16 76 26L74 40Z"
              fill="#f59e0b"
              stroke="#0b1116"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M90 37C92 27 86 23 80 29Z" fill="#fde68a" />
          </g>

          {/* Thân & đầu tròn kiểu Duolingo */}
          <rect
            x="24"
            y="24"
            width="72"
            height="82"
            rx="36"
            fill="url(#walky-fur)"
            stroke="#0b1116"
            strokeWidth="2.5"
          />

          {/* Bụng sáng màu */}
          <ellipse cx="60" cy="84" rx="22" ry="18" fill="#fef3c7" opacity="0.92" />

          {/* Đốm báo dễ thương hai bên má/thân */}
          <circle cx="33" cy="70" r="3.2" fill="#b45309" opacity="0.6" />
          <circle cx="37" cy="78" r="2.2" fill="#b45309" opacity="0.55" />
          <circle cx="87" cy="70" r="3.2" fill="#b45309" opacity="0.6" />
          <circle cx="83" cy="78" r="2.2" fill="#b45309" opacity="0.55" />

          {/* Băng đô thể thao xanh ngọc #10b981 đặc trưng WalkScan */}
          <path
            d="M25 41C40 34 80 34 95 41L94 50C79 44 41 44 26 50Z"
            fill="#10b981"
            stroke="#064e3b"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Dải băng đô bay phía sau */}
          <path
            d="M94 44L107 38L104 46L109 50L94 49Z"
            fill="#059669"
          />
          {/* Biểu tượng tia sét giữa băng đô */}
          <path
            d="M61.5 38.5L56.5 44H60.2L58.8 48.5L64 42.8H60.3L61.5 38.5Z"
            fill="#ffffff"
          />

          {/* Biểu cảm MẮT theo từng mood */}
          {isFire ? (
            <>
              {/* Mắt rực lửa tự hào */}
              <circle cx="44" cy="59" r="8.5" fill="#1f2937" />
              <circle cx="76" cy="59" r="8.5" fill="#1f2937" />
              <path
                d="M44 53C47 56 48 59 44 64C40 59 41 56 44 53Z"
                fill="#f97316"
              />
              <path
                d="M44 56.5C45.5 58 46 60 44 62.5C42 60 42.5 58 44 56.5Z"
                fill="#fde047"
              />
              <path
                d="M76 53C79 56 80 59 76 64C72 59 73 56 76 53Z"
                fill="#f97316"
              />
              <path
                d="M76 56.5C77.5 58 78 60 76 62.5C74 60 74.5 58 76 56.5Z"
                fill="#fde047"
              />
            </>
          ) : isSad ? (
            <>
              {/* Mắt mếu máo long lanh kiểu Duolingo */}
              <circle cx="44" cy="60" r="8.5" fill="#ffffff" />
              <circle cx="76" cy="60" r="8.5" fill="#ffffff" />
              <circle cx="45" cy="61" r="5.5" fill="#111827" />
              <circle cx="75" cy="61" r="5.5" fill="#111827" />
              <circle cx="43" cy="58.5" r="2.2" fill="#ffffff" />
              <circle cx="73" cy="58.5" r="2.2" fill="#ffffff" />
              {/* Lông mày cụp buồn */}
              <path
                d="M35 53L48 49"
                stroke="#78350f"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M85 53L72 49"
                stroke="#78350f"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              {/* Giọt nước mắt */}
              <path
                d="M36 66C36 66 33 70 33 72C33 73.7 34.3 75 36 75C37.7 75 39 73.7 39 72C39 70 36 66 36 66Z"
                fill="#38bdf8"
                className="animate-mascot-sweat"
              />
            </>
          ) : (
            <>
              {/* Mắt to tròn sáng ngời (welcome & sweat) */}
              <circle cx="44" cy="59" r="8.5" fill="#ffffff" />
              <circle cx="76" cy="59" r="8.5" fill="#ffffff" />
              <circle
                cx={isSweat ? 42 : 45}
                cy={isSweat ? 60 : 59}
                r="5.2"
                fill="#111827"
              />
              <circle
                cx={isSweat ? 74 : 75}
                cy={isSweat ? 60 : 59}
                r="5.2"
                fill="#111827"
              />
              <circle cx="43.5" cy="56.8" r="2" fill="#ffffff" />
              <circle cx="73.5" cy="56.8" r="2" fill="#ffffff" />
              {isSweat && (
                <>
                  {/* Lông mày lo lắng + giọt mồ hôi */}
                  <path
                    d="M36 51L48 53"
                    stroke="#78350f"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M84 51L72 53"
                    stroke="#78350f"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M88 53C88 53 84.5 58 84.5 60.5C84.5 62.4 86.1 64 88 64C89.9 64 91.5 62.4 91.5 60.5C91.5 58 88 53 88 53Z"
                    fill="#38bdf8"
                    className="animate-mascot-sweat"
                  />
                </>
              )}
            </>
          )}

          {/* Má hồng */}
          <ellipse cx="35" cy="67" rx="4.5" ry="2.5" fill="#fb7185" opacity="0.55" />
          <ellipse cx="85" cy="67" rx="4.5" ry="2.5" fill="#fb7185" opacity="0.55" />

          {/* Mũi & Miệng */}
          <path
            d="M57 65L63 65L60 69Z"
            fill="#1f2937"
            stroke="#1f2937"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {isSad ? (
            <path
              d="M53 76C56 72 64 72 67 76"
              stroke="#1f2937"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          ) : isSweat ? (
            <ellipse
              cx="60"
              cy="75"
              rx="4.2"
              ry="3"
              fill="#1f2937"
            />
          ) : (
            <path
              d="M52 71C55 78 65 78 68 71"
              fill={isFire ? '#ef4444' : '#fb7185'}
              stroke="#1f2937"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Tay trái & tay phải tùy trạng thái */}
          {isWelcome && (
            <>
              <ellipse
                cx="26"
                cy="80"
                rx="7"
                ry="10"
                transform="rotate(20 26 80)"
                fill="#f59e0b"
                stroke="#0b1116"
                strokeWidth="2.2"
              />
              <g className="animate-mascot-wave">
                <ellipse
                  cx="97"
                  cy="68"
                  rx="7.5"
                  ry="11"
                  transform="rotate(-32 97 68)"
                  fill="#f59e0b"
                  stroke="#0b1116"
                  strokeWidth="2.2"
                />
              </g>
            </>
          )}

          {isFire && (
            <>
              <ellipse
                cx="22"
                cy="66"
                rx="7"
                ry="11"
                transform="rotate(35 22 66)"
                fill="#f59e0b"
                stroke="#0b1116"
                strokeWidth="2.2"
              />
              <ellipse
                cx="98"
                cy="66"
                rx="7"
                ry="11"
                transform="rotate(-35 98 66)"
                fill="#f59e0b"
                stroke="#0b1116"
                strokeWidth="2.2"
              />
            </>
          )}

          {isSweat && (
            <>
              {/* Tay cầm đồng hồ bấm giờ nhỏ */}
              <ellipse
                cx="24"
                cy="80"
                rx="7"
                ry="9.5"
                transform="rotate(22 24 80)"
                fill="#f59e0b"
                stroke="#0b1116"
                strokeWidth="2.2"
              />
              <circle
                cx="18"
                cy="73"
                r="8.5"
                fill="#0f172a"
                stroke="#10b981"
                strokeWidth="2"
              />
              <path
                d="M18 69V73L21 75"
                stroke="#ffffff"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <ellipse
                cx="94"
                cy="82"
                rx="7"
                ry="9.5"
                transform="rotate(-18 94 82)"
                fill="#f59e0b"
                stroke="#0b1116"
                strokeWidth="2.2"
              />
            </>
          )}

          {isSad && (
            <>
              <ellipse
                cx="28"
                cy="86"
                rx="6.5"
                ry="9.5"
                transform="rotate(-12 28 86)"
                fill="#f59e0b"
                stroke="#0b1116"
                strokeWidth="2.2"
              />
              <ellipse
                cx="92"
                cy="86"
                rx="6.5"
                ry="9.5"
                transform="rotate(12 92 86)"
                fill="#f59e0b"
                stroke="#0b1116"
                strokeWidth="2.2"
              />
            </>
          )}

          {/* Giày chạy bộ xanh ngọc */}
          <rect
            x="36"
            y="99"
            width="18"
            height="10"
            rx="5"
            fill="#10b981"
            stroke="#0b1116"
            strokeWidth="2"
          />
          <rect
            x="66"
            y="99"
            width="18"
            height="10"
            rx="5"
            fill="#10b981"
            stroke="#0b1116"
            strokeWidth="2"
          />

          <defs>
            <linearGradient
              id="walky-fur"
              x1="60"
              y1="24"
              x2="60"
              y2="106"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#fcd34d" />
              <stop offset="1" stopColor="#f59e0b" />
            </linearGradient>
            <radialGradient
              id="walky-fire-aura"
              cx="0"
              cy="0"
              r="1"
              gradientUnits="userSpaceOnUse"
              gradientTransform="translate(60 54) rotate(90) scale(48)"
            >
              <stop stopColor="#f97316" />
              <stop offset="1" stopColor="#f97316" stopOpacity="0" />
            </radialGradient>
          </defs>
        </svg>
      </div>

      {speechBubble && bubblePosition === 'right' && (
        <div className="animate-mascot-pop relative rounded-2xl px-3 py-1.5 bg-white/[0.08] border border-emerald-accent/30 backdrop-blur-xl">
          <p className="text-[12px] font-medium leading-snug text-white">
            {speechBubble}
          </p>
        </div>
      )}
    </div>
  );
}
