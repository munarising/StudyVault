'use client'

import { useState } from 'react'
import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StarRatingProps {
  value: number
  onChange?: (value: number) => void
  readonly?: boolean
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
}

const SIZE_MAP = {
  sm: 13,
  md: 16,
  lg: 20,
}

export default function StarRating({
  value,
  onChange,
  readonly = false,
  size = 'md',
  showLabel = false,
}: StarRatingProps) {
  const [hovered, setHovered] = useState(0)
  const iconSize = SIZE_MAP[size]
  const interactive = !readonly && !!onChange

  const labels = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent']
  const displayValue = hovered || value

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map(star => (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onChange?.(star)}
            onMouseEnter={() => interactive && setHovered(star)}
            onMouseLeave={() => interactive && setHovered(0)}
            className={cn(
              'transition-transform',
              interactive && 'hover:scale-110 cursor-pointer',
              !interactive && 'cursor-default'
            )}
          >
            <Star
              size={iconSize}
              className={cn(
                'transition-colors',
                star <= displayValue
                  ? 'fill-amber-400 text-amber-400'
                  : 'fill-transparent text-slate-300 dark:text-slate-600'
              )}
            />
          </button>
        ))}
      </div>
      {showLabel && interactive && displayValue > 0 && (
        <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
          {labels[displayValue]}
        </span>
      )}
    </div>
  )
}
