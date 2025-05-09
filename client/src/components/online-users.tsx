import { useState } from "react";
import { ActiveRoomMember } from "@shared/schema";
import { 
  ChevronLeft, 
  ChevronRight,
  Users,
  Crown,
  Hammer
} from "lucide-react";
import UserAvatar from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface OnlineUsersProps {
  activeMembers: ActiveRoomMember[];
  currentUserId: number;
}

export default function OnlineUsers({ 
  activeMembers, 
  currentUserId 
}: OnlineUsersProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Sort members: current user first, then by role (owner, mod), then online, then away, then busy, then offline
  const sortedMembers = [...activeMembers].sort((a, b) => {
    // Current user first
    if (a.user.id === currentUserId) return -1;
    if (b.user.id === currentUserId) return 1;
    
    // Then by role: owner first, then moderators
    if (a.isOwner && !b.isOwner) return -1;
    if (!a.isOwner && b.isOwner) return 1;
    if (a.isModerator && !b.isModerator) return -1;
    if (!a.isModerator && b.isModerator) return 1;
    
    // Then by status
    const statusPriority = { 
      online: 0, 
      away: 1, 
      busy: 2, 
      offline: 3 
    };
    const statusA = statusPriority[(a.user.status?.toLowerCase() as keyof typeof statusPriority)] || 4;
    const statusB = statusPriority[(b.user.status?.toLowerCase() as keyof typeof statusPriority)] || 4;
    
    if (statusA !== statusB) {
      return statusA - statusB;
    }
    
    // Finally by display name
    return a.user.displayName.localeCompare(b.user.displayName);
  });
  
  // Get status indicator color
  const getStatusColor = (status: string) => {
    const normalizedStatus = status?.toLowerCase();
    switch (normalizedStatus) {
      case 'online': return 'bg-green-500';
      case 'away': return 'bg-yellow-500';
      case 'busy': return 'bg-red-500';
      case 'offline': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };
  
  return (
    <div className={`${isExpanded ? 'w-60' : 'w-16'} bg-gray-100 dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 h-full transition-all duration-200 flex flex-col`}>
      {/* Header */}
      <div className="p-2 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
        <div className="flex items-center overflow-hidden">
          <Users className="h-5 w-5 flex-shrink-0" />
          {isExpanded && (
            <span className="ml-2 font-medium truncate">Online Users</span>
          )}
        </div>
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setIsExpanded(!isExpanded)} 
          className="h-7 w-7"
        >
          {isExpanded ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>
      
      {/* User list */}
      <div className="flex-1 overflow-y-auto p-2">
        <div className="space-y-2">
          {sortedMembers.map((member) => (
            <TooltipProvider key={member.user.id}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className={`flex items-center p-1.5 ${isExpanded ? 'justify-start' : 'justify-center'} rounded-md hover:bg-gray-200 dark:hover:bg-gray-800`}>
                    <div className="relative">
                      <UserAvatar 
                        username={member.user.displayName} 
                        avatarUrl={member.user.avatarUrl}
                        size="small" 
                      />
                      <div className={`absolute bottom-0 right-0 h-2.5 w-2.5 ${getStatusColor(member.user.status)} rounded-full border-2 border-white dark:border-gray-900`} />
                      {!isExpanded && member.isOwner && (
                        <div className="absolute -top-1 -right-1 bg-white dark:bg-gray-800 rounded-full p-0.5">
                          <Crown className="h-3 w-3 text-amber-500" />
                        </div>
                      )}
                      {!isExpanded && !member.isOwner && member.isModerator && (
                        <div className="absolute -top-1 -right-1 bg-white dark:bg-gray-800 rounded-full p-0.5">
                          <Hammer className="h-3 w-3 text-blue-500" />
                        </div>
                      )}
                    </div>
                    {isExpanded && (
                      <div className="ml-2 overflow-hidden">
                        <div className="font-medium text-sm truncate flex items-center gap-1">
                          {member.user.displayName}
                          {member.isOwner && (
                            <Crown className="h-3 w-3 text-amber-500" />
                          )}
                          {!member.isOwner && member.isModerator && (
                            <Hammer className="h-3 w-3 text-blue-500" />
                          )}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          {member.user.statusMessage || getStatusText(member.user.status)}
                        </div>
                      </div>
                    )}
                  </div>
                </TooltipTrigger>
                <TooltipContent side={isExpanded ? "right" : "left"}>
                  <div>
                    <div className="font-semibold flex items-center gap-1">
                      {member.user.displayName}
                      {member.isOwner && (
                        <span title="Owner">
                          <Crown className="h-3 w-3 text-amber-500" />
                        </span>
                      )}
                      {!member.isOwner && member.isModerator && (
                        <span title="Moderator">
                          <Hammer className="h-3 w-3 text-blue-500" />
                        </span>
                      )}
                    </div>
                    <div className="text-xs">@{member.user.username}</div>
                    {member.isOwner && <div className="text-xs text-amber-500 font-semibold">Owner</div>}
                    {!member.isOwner && member.isModerator && <div className="text-xs text-blue-500 font-semibold">Moderator</div>}
                    <div className="text-xs mt-1 capitalize">
                      {getStatusText(member.user.status)}
                      {member.user.statusMessage && `: ${member.user.statusMessage}`}
                    </div>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ))}
        </div>
      </div>
    </div>
  );
}

function getStatusText(status: string): string {
  const normalizedStatus = status?.toLowerCase();
  switch (normalizedStatus) {
    case 'online': return 'Online';
    case 'away': return 'Away';
    case 'busy': return 'Busy';
    case 'offline': return 'Offline';
    default: return status || 'Offline';
  }
}