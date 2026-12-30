// client/src/components/home/BreakingTicker.tsx
import { Link } from 'react-router-dom';
import { Zap } from 'lucide-react';
import type { Category } from '../../types';


interface BreakingItem {
  _id: string;
  title: string;
  slug: string;
  category?: Category;
}

interface Props {
  items: BreakingItem[];
}

export default function BreakingTicker({ items }: Props) {
  if (!items.length) return null;

  const doubled = [...items, ...items];

  return (
    <div className="bg-brand-red">
      <div className="flex items-center min-h-[46px]">
        {/* Yellow BREAKING pill */}
        <div className="flex-shrink-0 flex items-center gap-2 px-4 sm:px-5 bg-brand-yellow min-h-[46px]">
          <Zap size={16} className="text-brand-navy fill-current" />
          <span className="font-black font-sans uppercase text-brand-navy whitespace-nowrap text-[12px] tracking-[0.14em]">
            Breaking
          </span>
        </div>

        {/* Ticker — pauses on hover & respects reduced motion */}
        <div className="flex-1 overflow-hidden relative h-[46px] group">
          <div
            className="flex items-center h-full w-max ticker-animate group-hover:[animation-play-state:paused] motion-reduce:animate-none"
            style={{ willChange: 'transform' }}
          >
            {doubled.map((item, i) => (
              <Link
                key={`${item._id}-${i}`}
                to={`/article/${item.slug}`}
                className="flex-shrink-0 px-6 font-sans font-semibold text-white hover:text-brand-yellow transition-colors whitespace-nowrap no-underline text-[15px]"
              >
                {item.title}
                <span className="mx-5 opacity-50 text-white" aria-hidden="true">·</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}