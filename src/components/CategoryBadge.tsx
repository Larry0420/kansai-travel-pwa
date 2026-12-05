import React from 'react';
import {
  Plane,
  Train,
  BedDouble,
  Landmark,
  Utensils,
  ShoppingBag,
  AlertTriangle,
  MapPin,
} from 'lucide-react';
import { CategoryType } from '../types/trip';

export const CATEGORY_META: Record<
  CategoryType | 'station',
  { label: string; color: string; bg: string; border: string }
> = {
  flight: {
    label: '航班',
    color: 'text-[#1B365D]',
    bg: 'bg-[#E6ECF5]',
    border: 'border-[#B8C7DE]',
  },
  transit: {
    label: '交通',
    color: 'text-[#0F4C81]',
    bg: 'bg-[#E5F0FA]',
    border: 'border-[#B6D4F0]',
  },
  station: {
    label: '車站',
    color: 'text-[#1E40AF]',
    bg: 'bg-[#EFF6FF]',
    border: 'border-[#BFDBFE]',
  },
  hotel: {
    label: '住宿',
    color: 'text-[#7C2D12]',
    bg: 'bg-[#FEF0E8]',
    border: 'border-[#F6C8AF]',
  },
  sightseeing: {
    label: '景點',
    color: 'text-[#1F5C3F]',
    bg: 'bg-[#E7F4EC]',
    border: 'border-[#B5DEC6]',
  },
  food: {
    label: '餐飲',
    color: 'text-[#9A3412]',
    bg: 'bg-[#FFF3E6]',
    border: 'border-[#FCD2A8]',
  },
  shopping: {
    label: '逛街手信',
    color: 'text-[#6B21A8]',
    bg: 'bg-[#F5ECFC]',
    border: 'border-[#DFC3F5]',
  },
  alert: {
    label: '提醒',
    color: 'text-[#991B1B]',
    bg: 'bg-[#FEE2E2]',
    border: 'border-[#FCA5A5]',
  },
};

export const CategoryIcon: React.FC<{ category: CategoryType | 'station'; className?: string }> = ({
  category,
  className = 'w-4 h-4',
}) => {
  switch (category) {
    case 'flight':
      return <Plane className={className} />;
    case 'transit':
    case 'station':
      return <Train className={className} />;
    case 'hotel':
      return <BedDouble className={className} />;
    case 'sightseeing':
      return <Landmark className={className} />;
    case 'food':
      return <Utensils className={className} />;
    case 'shopping':
      return <ShoppingBag className={className} />;
    case 'alert':
      return <AlertTriangle className={className} />;
    default:
      return <MapPin className={className} />;
  }
};

export const CategoryBadge: React.FC<{ category: CategoryType | 'station' }> = ({ category }) => {
  const meta = CATEGORY_META[category] ?? CATEGORY_META.sightseeing;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${meta.bg} ${meta.color} ${meta.border}`}
    >
      <CategoryIcon category={category} className="w-3 h-3" />
      {meta.label}
    </span>
  );
};
