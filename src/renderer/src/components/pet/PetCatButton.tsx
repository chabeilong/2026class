import type { PetAppearance } from '@shared/types';
import { Dumbbell, Heart, Sparkles } from 'lucide-react';

import type { PetDragHandlers } from '../../hooks/use-pet-drag';
import { CatSprite, type PetMood } from './CatSprite';

interface PetCatButtonProps {
  mood: PetMood;
  appearance: PetAppearance;
  dragging: boolean;
  handlers: PetDragHandlers;
  onHoverChange: (hovered: boolean) => void;
}

export function PetCatButton({
  mood,
  appearance,
  dragging,
  handlers,
  onHoverChange,
}: PetCatButtonProps) {
  const isHappy = mood === 'happy';
  const isPowerCat = appearance === 'orange';
  const animationClass = isHappy ? 'animate-pet-pop' : 'animate-pet-breathe';
  const cursorClass = dragging ? 'cursor-grabbing' : 'cursor-grab';

  return (
    <button
      type="button"
      aria-label="喵时小猫：单击说句话，双击打开统计面板，按住可以拖动"
      data-pet-hit="true"
      draggable={false}
      {...handlers}
      onPointerEnter={() => onHoverChange(true)}
      onPointerLeave={() => onHoverChange(false)}
      className={`relative block touch-none rounded-full bg-transparent p-0 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange ${cursorClass}`}
    >
      <CatSprite
        mood={mood}
        appearance={appearance}
        className={`h-[148px] w-[148px] ${animationClass}`}
      />
      {isHappy ? (
        <>
          <span
            className="pointer-events-none absolute -right-1 top-3 animate-heart-float"
            data-feature={isPowerCat ? 'pet-dumbbell' : 'pet-heart'}
          >
            {isPowerCat ? (
              <Dumbbell className="h-5 w-5 text-ink" strokeWidth={2.4} />
            ) : (
              <Heart className="h-5 w-5 fill-rose text-ink" strokeWidth={2.2} />
            )}
          </span>
          <span
            className="pointer-events-none absolute -left-2 top-8 animate-heart-float"
            style={{ animationDelay: '0.18s' }}
          >
            <Sparkles className="h-4 w-4 text-sunny" strokeWidth={2.5} />
          </span>
        </>
      ) : null}
    </button>
  );
}
