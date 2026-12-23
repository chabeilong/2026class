export type PetMood = 'idle' | 'happy' | 'sleepy' | 'reminding';

interface CatSpriteProps {
  mood: PetMood;
  className?: string;
}

export function CatSprite({ mood, className = '' }: CatSpriteProps) {
  const isHappy = mood === 'happy';
  const isSleepy = mood === 'sleepy';
  const isReminding = mood === 'reminding';

  return (
    <svg
      viewBox="0 0 220 220"
      role="img"
      aria-label="喵时小猫"
      className={`overflow-visible ${className}`}
    >
      <ellipse cx="110" cy="207" rx="72" ry="10" fill="#2B2A33" opacity="0.12" />

      <g
        style={{ transformBox: 'fill-box', transformOrigin: '0% 100%' }}
        className="animate-cat-tail"
      >
        <path
          d="M156 156 C192 154 202 122 190 100 C184 89 171 94 177 106 C186 123 177 141 152 142"
          fill="#FF9A5C"
          stroke="#2B2A33"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      <ellipse cx="110" cy="160" rx="52" ry="42" fill="#FF9A5C" stroke="#2B2A33" strokeWidth="6" />
      <ellipse cx="110" cy="170" rx="30" ry="24" fill="#FFF8EC" />

      {isReminding ? (
        <g transform="rotate(-3 110 166)">
          <rect
            x="50"
            y="144"
            width="120"
            height="46"
            rx="11"
            fill="#FFF8EC"
            stroke="#2B2A33"
            strokeWidth="5"
          />
          <text
            x="110"
            y="175"
            textAnchor="middle"
            fontSize="19"
            fontWeight="800"
            fill="#2B2A33"
            fontFamily="Nunito, PingFang SC, sans-serif"
          >
            休息一下
          </text>
        </g>
      ) : null}

      <ellipse cx="82" cy="190" rx="17" ry="10" fill="#FFF8EC" stroke="#2B2A33" strokeWidth="5" />
      <ellipse cx="138" cy="190" rx="17" ry="10" fill="#FFF8EC" stroke="#2B2A33" strokeWidth="5" />
      <path
        d="M78 191 L78 195 M86 191 L86 195 M132 191 L132 195 M140 191 L140 195"
        stroke="#2B2A33"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.5"
      />

      <path
        d="M58 68 L44 22 Q42 14 50 18 L94 44 Z"
        fill="#FF9A5C"
        stroke="#2B2A33"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path d="M58 60 L49 32 L78 46 Z" fill="#FF7A90" />
      <path
        d="M162 68 L176 22 Q178 14 170 18 L126 44 Z"
        fill="#FF9A5C"
        stroke="#2B2A33"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path d="M162 60 L171 32 L142 46 Z" fill="#FF7A90" />

      <path d="M94 42 Q110 32 126 42 L120 76 Q110 70 100 76 Z" fill="#FFF8EC" opacity="0.92" />
      <circle cx="110" cy="96" r="56" fill="#FF9A5C" stroke="#2B2A33" strokeWidth="6" />
      <ellipse cx="110" cy="112" rx="39" ry="27" fill="#FFF8EC" />

      <g
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        className={isSleepy ? '' : 'animate-cat-blink'}
      >
        {isSleepy ? (
          <>
            <path
              d="M72 96 Q84 105 96 96"
              fill="none"
              stroke="#2B2A33"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M124 96 Q136 105 148 96"
              fill="none"
              stroke="#2B2A33"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </>
        ) : isHappy ? (
          <>
            <path
              d="M72 99 Q84 86 96 99"
              fill="none"
              stroke="#2B2A33"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M124 99 Q136 86 148 99"
              fill="none"
              stroke="#2B2A33"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <ellipse cx="84" cy="96" rx="11" ry="13" fill="#2B2A33" />
            <circle cx="80" cy="91" r="4" fill="#FFFFFF" />
            <circle cx="88" cy="101" r="2" fill="#FFD166" />
            <ellipse cx="136" cy="96" rx="11" ry="13" fill="#2B2A33" />
            <circle cx="132" cy="91" r="4" fill="#FFFFFF" />
            <circle cx="140" cy="101" r="2" fill="#FFD166" />
          </>
        )}
      </g>

      <circle cx="68" cy="116" r="9" fill="#FF7A90" opacity="0.55" />
      <circle cx="152" cy="116" r="9" fill="#FF7A90" opacity="0.55" />

      <path
        d="M105 106 L115 106 L110 112 Z"
        fill="#FF7A90"
        stroke="#2B2A33"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {isHappy ? (
        <ellipse cx="110" cy="124" rx="10" ry="8" fill="#FF7A90" stroke="#2B2A33" strokeWidth="3" />
      ) : isReminding ? (
        <circle cx="110" cy="124" r="5" fill="#2B2A33" opacity="0.82" />
      ) : isSleepy ? (
        <path
          d="M102 124 Q110 130 118 124"
          fill="none"
          stroke="#2B2A33"
          strokeWidth="4"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M100 121 Q105 127 110 122 Q115 127 120 121"
          fill="none"
          stroke="#2B2A33"
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}

      <path
        d="M50 108 L28 102 M50 118 L28 122 M170 108 L192 102 M170 118 L192 122"
        stroke="#2B2A33"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.8"
      />

      {isSleepy ? (
        <g className="animate-zzz-float">
          <text x="164" y="64" fontSize="20" fontWeight="800" fill="#2B2A33">
            Z
          </text>
          <text x="178" y="46" fontSize="14" fontWeight="800" fill="#2B2A33">
            z
          </text>
        </g>
      ) : null}

      {isHappy ? (
        <>
          <g className="animate-heart-float">
            <path
              d="M30 52 C24 44 12 48 16 58 C18 64 30 72 30 72 C30 72 42 64 44 58 C48 48 36 44 30 52 Z"
              fill="#FF7A90"
              stroke="#2B2A33"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </g>
          <g className="animate-heart-float" style={{ animationDelay: '0.25s' }}>
            <path
              d="M190 38 C186 32 178 35 181 42 C182 46 190 52 190 52 C190 52 198 46 199 42 C202 35 194 32 190 38 Z"
              fill="#FFD166"
              stroke="#2B2A33"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>
        </>
      ) : null}
    </svg>
  );
}
