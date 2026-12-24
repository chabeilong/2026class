import type { PetMood } from './CatSprite';

interface BlackCatOverlaysProps {
  mood: PetMood;
  irisColor: string;
}

export function BlackCatOverlays({ mood, irisColor }: BlackCatOverlaysProps) {
  const isHappy = mood === 'happy';
  const isSleepy = mood === 'sleepy';
  const isReminding = mood === 'reminding';

  return (
    <>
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

      {isSleepy ? (
        <g className="animate-zzz-float">
          <text x="164" y="64" fontSize="20" fontWeight="800" fill={irisColor}>
            Z
          </text>
          <text x="178" y="46" fontSize="14" fontWeight="800" fill={irisColor}>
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
    </>
  );
}
