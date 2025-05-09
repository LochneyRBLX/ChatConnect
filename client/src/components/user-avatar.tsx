import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  username: string;
  avatarUrl?: string | null;
  size?: "xs" | "small" | "default" | "large";
  status?: string;
  statusPosition?: "top-right" | "bottom-right";
}

// Generate a deterministic background color based on username
const generateColor = (name: string): string => {
  const colors = [
    "bg-red-100 text-red-500 dark:bg-red-900/30 dark:text-red-300",
    "bg-blue-100 text-blue-500 dark:bg-blue-900/30 dark:text-blue-300",
    "bg-green-100 text-green-500 dark:bg-green-900/30 dark:text-green-300",
    "bg-yellow-100 text-yellow-500 dark:bg-yellow-900/30 dark:text-yellow-300",
    "bg-purple-100 text-purple-500 dark:bg-purple-900/30 dark:text-purple-300",
    "bg-pink-100 text-pink-500 dark:bg-pink-900/30 dark:text-pink-300",
    "bg-indigo-100 text-indigo-500 dark:bg-indigo-900/30 dark:text-indigo-300",
    "bg-orange-100 text-orange-500 dark:bg-orange-900/30 dark:text-orange-300",
  ];
  
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  return colors[Math.abs(hash) % colors.length];
};

// Get initials from name
const getInitials = (name: string): string => {
  if (!name) return "?";
  
  const parts = name.split(" ");
  if (parts.length === 1) {
    return name.substring(0, 2).toUpperCase();
  }
  
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export default function UserAvatar({ 
  username, 
  avatarUrl, 
  size = "default", 
  status, 
  statusPosition = "bottom-right" 
}: UserAvatarProps) {
  const colorClass = generateColor(username);
  const initials = getInitials(username);
  
  const sizeClass = {
    xs: "h-6 w-6 text-[10px]",
    small: "h-8 w-8 text-xs",
    default: "h-10 w-10 text-sm",
    large: "h-14 w-14 text-base",
  }[size];
  
  // Status indicator size based on avatar size
  const statusSize = {
    xs: "h-2 w-2",
    small: "h-2.5 w-2.5",
    default: "h-3 w-3",
    large: "h-4 w-4",
  }[size];
  
  // Status color
  const statusColor = status ? {
    online: "bg-green-500",
    away: "bg-yellow-500",
    busy: "bg-red-500",
    offline: "bg-gray-400 dark:bg-gray-600",
  }[status.toLowerCase()] || "bg-gray-400 dark:bg-gray-600" : "";
  
  // Status position
  const positionClass = {
    "top-right": "top-0 right-0",
    "bottom-right": "bottom-0 right-0",
  }[statusPosition];
  
  return (
    <div className="relative inline-flex">
      <Avatar className={sizeClass}>
        {avatarUrl && <AvatarImage src={avatarUrl} alt={username} />}
        <AvatarFallback className={colorClass}>
          {initials}
        </AvatarFallback>
      </Avatar>
      
      {status && (
        <span className={cn(
          "absolute block rounded-full ring-2 ring-white dark:ring-gray-800", 
          statusColor, 
          statusSize, 
          positionClass
        )} />
      )}
    </div>
  );
}
