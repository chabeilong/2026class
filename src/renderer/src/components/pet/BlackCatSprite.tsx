import { BlackCatOverlays } from './BlackCatOverlays';
import { CAT_PALETTES } from './cat-palette';
import type { PetMood } from './CatSprite';

interface BlackCatSpriteProps {
  mood: PetMood;
  className?: string;
}

const palette = CAT_PALETTES.black;
const IRIS = '#86D96B';
const FACE_LINE = '#B79AA3';
const NOSE = '#FF9BB0';
const TAIL = 'M148 152 C170 158 176 178 172 196 C168 210 148 212 122 208';

export function BlackCatSprite({ mood, className = '' }: BlackCatSpriteProps) {
  const isHappy = mood === 'happy';
  const isSleepy = mood === 'sleepy';

  return (
    <svg
      viewBox="0 0 220 220"
      role="img"
      aria-label="喵时小猫"
      data-appearance="black"
      data-pose="sitting"
      className={`overflow-visible ${className}`}
    >
      <ellipse cx="110" cy="207" rx="62" ry="10" fill={palette.outline} opacity="0.18" />

      <path
        data-feature="wrapped-tail"
        d={TAIL}
        fill="none"
        stroke={palette.outline}
        strokeWidth="20"
        strokeLinecap="round"
      />
      <path d={TAIL} fill="none" stroke={palette.body} strokeWidth="14" strokeLinecap="round" />

      <ellipse
        cx="80"
        cy="170"
        rx="26"
        ry="31"
        fill={palette.body}
        stroke={palette.outline}
        strokeWidth="5"
      />
      <ellipse
        cx="140"
        cy="170"
        rx="26"
        ry="31"
        fill={palette.body}
        stroke={palette.outline}
        strokeWidth="5"
      />

      <path
        d="M110 80 C86 82 74 108 74 146 C74 176 88 198 110 198 C132 198 146 176 146 146 C146 108 134 82 110 80 Z"
        fill={palette.body}
        stroke={palette.outline}
        strokeWidth="5"
      />

      <path
        data-feature="straight-front-leg"
        d="M94 132 C92 154 93 178 95 194 C96 200 107 200 108 194 C109 178 109 154 107 136 Z"
        fill={palette.body}
      />
      <path
        data-feature="straight-front-leg"
        d="M126 132 C128 154 127 178 125 194 C124 200 113 200 112 194 C111 178 111 154 113 136 Z"
        fill={palette.body}
      />
      <path
        d="M110 162 C110 174 110 184 110 193 M95 162 C94 176 94 186 95 193 M125 162 C126 176 126 186 125 193"
        fill="none"
        stroke={palette.outline}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <ellipse
        cx="101"
        cy="198"
        rx="10"
        ry="6"
        fill={palette.body}
        stroke={palette.outline}
        strokeWidth="3"
      />
      <ellipse
        cx="119"
        cy="198"
        rx="10"
        ry="6"
        fill={palette.body}
        stroke={palette.outline}
        strokeWidth="3"
      />
      <path
        d="M97 199 L97 202 M103 199 L103 202 M117 199 L117 202 M123 199 L123 202"
        stroke={palette.belly}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.8"
      />

      <path
        d="M64 66 L54 30 L92 46 Q110 40 128 46 L166 30 L156 66 C160 86 154 108 138 122 C126 132 94 132 82 122 C66 108 60 86 64 66 Z"
        fill={palette.body}
        stroke={palette.outline}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M68 58 L60 36 L86 48 Z" fill={palette.earInner} />
      <path d="M152 58 L160 36 L134 48 Z" fill={palette.earInner} />

      <g
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        className={isSleepy ? '' : 'animate-cat-blink'}
      >
        {isSleepy ? (
          <>
            <path
              d="M81 88 Q92 96 103 88"
              fill="none"
              stroke={IRIS}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M117 88 Q128 96 139 88"
              fill="none"
              stroke={IRIS}
              strokeWidth="4"
              strokeLinecap="round"
            />
          </>
        ) : isHappy ? (
          <>
            <path
              d="M81 90 Q92 78 103 90"
              fill="none"
              stroke={IRIS}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M117 90 Q128 78 139 90"
              fill="none"
              stroke={IRIS}
              strokeWidth="4"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <g transform="rotate(-6 92 86)">
              <ellipse
                cx="92"
                cy="86"
                rx="10"
                ry="10"
                fill={IRIS}
                stroke={palette.outline}
                strokeWidth="2.5"
              />
              <ellipse
                data-feature="vertical-pupil"
                cx="92"
                cy="86"
                rx="2.4"
                ry="7.6"
                fill={palette.outline}
              />
              <circle cx="88" cy="81" r="2.2" fill="#FFFFFF" />
            </g>
            <g transform="rotate(6 128 86)">
              <ellipse
                cx="128"
                cy="86"
                rx="10"
                ry="10"
                fill={IRIS}
                stroke={palette.outline}
                strokeWidth="2.5"
              />
              <ellipse
                data-feature="vertical-pupil"
                cx="128"
                cy="86"
                rx="2.4"
                ry="7.6"
                fill={palette.outline}
              />
              <circle cx="124" cy="81" r="2.2" fill="#FFFFFF" />
            </g>
          </>
        )}
      </g>

      <path
        d="M104 102 Q110 99 116 102 L113 107 Q110 109 107 107 Z"
        fill={NOSE}
        stroke="#E07A91"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        data-feature="mercedes-mouth"
        d="M110 110.5 L110 117 M110 117 L104 120.5 M110 117 L116 120.5"
        fill="none"
        stroke={FACE_LINE}
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      <path
        d="M66 106 L38 100 M66 114 L38 118 M154 106 L182 100 M154 114 L182 118"
        stroke={palette.whisker}
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.75"
      />

      <BlackCatOverlays mood={mood} irisColor={IRIS} />
    </svg>
  );
}
