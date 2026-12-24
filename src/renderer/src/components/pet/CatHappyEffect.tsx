interface CatHappyEffectProps {
  isPowerCat: boolean;
}

const DUMBBELL =
  'M-20 -5 h4 v10 h-4 z M-16 -8 h6 v16 h-6 z M-10 -2 h20 v4 h-20 z M10 -8 h6 v16 h-6 z M16 -5 h4 v10 h-4 z';

export function CatHappyEffect({ isPowerCat }: CatHappyEffectProps) {
  return (
    <>
      <g className="animate-heart-float">
        {isPowerCat ? (
          <path
            data-feature="dumbbell"
            d={DUMBBELL}
            transform="translate(30 58) rotate(-18)"
            fill="#FF7A90"
            stroke="#2B2A33"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M30 52 C24 44 12 48 16 58 C18 64 30 72 30 72 C30 72 42 64 44 58 C48 48 36 44 30 52 Z"
            fill="#FF7A90"
            stroke="#2B2A33"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
      </g>
      <g className="animate-heart-float" style={{ animationDelay: '0.25s' }}>
        {isPowerCat ? (
          <path
            data-feature="dumbbell"
            d={DUMBBELL}
            transform="translate(190 46) scale(0.75) rotate(16)"
            fill="#FFD166"
            stroke="#2B2A33"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M190 38 C186 32 178 35 181 42 C182 46 190 52 190 52 C190 52 198 46 199 42 C202 35 194 32 190 38 Z"
            fill="#FFD166"
            stroke="#2B2A33"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}
      </g>
    </>
  );
}
