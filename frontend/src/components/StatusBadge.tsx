import type { ItemStatus } from '../types';

interface StatusBadgeProps {
  status: ItemStatus;
  onClick?: () => void;
}

export function StatusBadge({ status, onClick }: StatusBadgeProps) {
  const colors = {
    wishlist: 'bg-blue-100 text-blue-800',
    watching: 'bg-yellow-100 text-yellow-800',
    purchased: 'bg-green-100 text-green-800',
  };

  const labels = {
    wishlist: 'Wishlist',
    watching: 'Watching',
    purchased: 'Purchased',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[status]} ${
        onClick ? 'cursor-pointer hover:opacity-80' : ''
      }`}
      onClick={onClick}
    >
      {labels[status]}
    </span>
  );
}
