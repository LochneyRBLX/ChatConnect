import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface UserAvatarProps {
  username: string;
  avatarUrl?: string | null;
  size?: "xs" | "small" | "default" | "large";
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

export default function UserAvatar({ username, avatarUrl, size = "default" }: UserAvatarProps) {
  const colorClass = generateColor(username);
  const initials = getInitials(username);
  
  const sizeClass = {
    xs: "h-6 w-6 text-[10px]",
    small: "h-8 w-8 text-xs",
    default: "h-10 w-10 text-sm",
    large: "h-14 w-14 text-base",
  }[size];
  
  return (
    <Avatar className={sizeClass}>
      {avatarUrl && <AvatarImage src={avatarUrl} alt={username} />}
      <AvatarFallback className={colorClass}>
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
