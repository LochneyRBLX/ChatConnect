import { USER_STATUS } from '@shared/schema';
import { Circle } from 'lucide-react';

interface UserStatusProps {
  status: string;
  className?: string;
}

export function UserStatus({ status, className = '' }: UserStatusProps) {
  let color;
  
  // Normalize status to lowercase for consistent comparison
  const normalizedStatus = status?.toLowerCase();
  
  switch (normalizedStatus) {
    case USER_STATUS.ONLINE:
      color = 'text-green-500';
      break;
    case USER_STATUS.AWAY:
      color = 'text-yellow-500';
      break;
    case USER_STATUS.BUSY:
      color = 'text-red-500';
      break;
    case USER_STATUS.OFFLINE:
    default:
      color = 'text-gray-500';
      break;
  }
  
  return (
    <Circle className={`h-3 w-3 fill-current ${color} ${className}`} />
  );
}