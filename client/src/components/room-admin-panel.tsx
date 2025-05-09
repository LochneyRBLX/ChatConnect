import { useState, useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import UserAvatar from "@/components/user-avatar";
import { Shield, X, Ban, MessageSquareOff, Crown, Hammer, Check } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface RoomMember {
  id: number;
  roomId: number;
  userId: number;
  isActive: boolean;
  joinedAt: string;
  lastActive: string;
  isModerator: boolean;
  isOwner: boolean;
  isBanned: boolean;
  isMuted: boolean;
  muteEndTime: string | null;
  user: {
    id: number;
    username: string;
    displayName: string;
    status: string;
    statusMessage: string | null;
    avatarUrl: string | null;
  };
}

interface RoomAdminPanelProps {
  roomId: number;
  currentUserId: number;
  open: boolean;
  onClose: () => void;
  initialMembers?: any[]; // Accept any member type (ActiveRoomMember or RoomMember)
}

export default function RoomAdminPanel({
  roomId,
  currentUserId,
  open,
  onClose,
  initialMembers = []
}: RoomAdminPanelProps) {
  const [activeTab, setActiveTab] = useState("members");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  useEffect(() => {
    if (open) {
      // Load data when panel opens
      setActiveTab("members");
    }
  }, [open]);
  
  // Fetch room members - fall back to initialMembers if provided
  const {
    data: apiMembers = [],
    isLoading,
    refetch
  } = useQuery<RoomMember[]>({
    queryKey: [`/api/rooms/${roomId}/members`],
    enabled: open,
  });
  
  // Use initialMembers from WebSocket if available, otherwise use API data
  const members = initialMembers?.length > 0 ? initialMembers : apiMembers;
  
  // Get current user's permissions
  const currentUserMember = members.find(m => m.userId === currentUserId);
  const isCurrentUserOwner = currentUserMember?.isOwner || false;
  
  // Helper function to determine if the current user can perform an action on a member
  const canModifyMember = (member: RoomMember) => {
    // Can't modify yourself
    if (member.userId === currentUserId) {
      return false;
    }
    
    // Only owners can modify other owners
    if (member.isOwner && !isCurrentUserOwner) {
      return false;
    }
    
    // Only owners can modify moderators
    if (member.isModerator && !isCurrentUserOwner) {
      return false;
    }

    // Current user must be a moderator or owner to modify others
    if (!currentUserMember?.isModerator && !isCurrentUserOwner) {
      return false;
    }
    
    return true;
  };
  
  // Mutation to set moderator status
  const modMutation = useMutation({
    mutationFn: async ({ userId, isMod }: { userId: number, isMod: boolean }) => {
      const res = await apiRequest(
        "PATCH", 
        `/api/rooms/${roomId}/members/${userId}`,
        { isModerator: isMod }
      );
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: [`/api/rooms/${roomId}/members`]});
      refetch();
      toast({
        title: "User updated",
        description: "Moderator status has been updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error updating user",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Mutation to ban/unban a user
  const banMutation = useMutation({
    mutationFn: async ({ userId, isBanned }: { userId: number, isBanned: boolean }) => {
      const res = await apiRequest(
        "PATCH", 
        `/api/rooms/${roomId}/members/${userId}`,
        { isBanned }
      );
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: [`/api/rooms/${roomId}/members`]});
      refetch();
      toast({
        title: "User updated",
        description: "Ban status has been updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error updating user",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Mutation to mute a user in the room
  const muteMutation = useMutation({
    mutationFn: async ({ userId, minutes }: { userId: number, minutes: number }) => {
      // Create a timestamp for when the mute should end
      const muteEndTime = new Date();
      muteEndTime.setMinutes(muteEndTime.getMinutes() + minutes);
      
      // Send the mute request to the server
      const res = await apiRequest(
        "PATCH", 
        `/api/rooms/${roomId}/members/${userId}`,
        { 
          isMuted: true,
          muteEndTime: muteEndTime.toISOString()
        }
      );
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: [`/api/rooms/${roomId}/members`]});
      refetch();
      toast({
        title: "User muted",
        description: "User has been muted and cannot send messages.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error muting user",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Mutation to unmute a user in the room
  const unmuteMutation = useMutation({
    mutationFn: async (userId: number) => {
      // Send the unmute request to the server
      const res = await apiRequest(
        "PATCH", 
        `/api/rooms/${roomId}/members/${userId}`,
        { 
          isMuted: false,
          muteEndTime: null
        }
      );
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: [`/api/rooms/${roomId}/members`]});
      refetch();
      toast({
        title: "User unmuted",
        description: "User can now send messages in the room.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error unmuting user",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  const handleToggleModerator = (userId: number, currentStatus: boolean) => {
    modMutation.mutate({ userId, isMod: !currentStatus });
  };
  
  const handleToggleBan = (userId: number, currentStatus: boolean) => {
    banMutation.mutate({ userId, isBanned: !currentStatus });
  };
  
  const handleMuteUser = (userId: number, minutes: number) => {
    muteMutation.mutate({ userId, minutes });
  };
  
  const handleUnmuteUser = (userId: number) => {
    unmuteMutation.mutate(userId);
  };
  
  // Normalize members to ensure all properties are consistent
  const normalizedMembers = members.map(m => ({
    ...m,
    // Ensure these are boolean values, not undefined or null
    isBanned: !!m.isBanned,
    isActive: !!m.isActive,
    isModerator: !!m.isModerator,
    isOwner: !!m.isOwner,
    isMuted: !!m.isMuted
  }));
  
  // Helper to sort by role: owner first, then moderators, then regular users
  const sortByRole = (a: RoomMember, b: RoomMember) => {
    // Owner always comes first
    if (a.isOwner && !b.isOwner) return -1;
    if (!a.isOwner && b.isOwner) return 1;
    
    // Then moderators
    if (a.isModerator && !b.isModerator) return -1;
    if (!a.isModerator && b.isModerator) return 1;
    
    // Then sort by display name
    return a.user.displayName.localeCompare(b.user.displayName);
  };
  
  // Filter members into appropriate categories
  // Banned members take priority over other categories
  const bannedMembers = normalizedMembers.filter(m => m.isBanned === true).sort(sortByRole);
  const activeMembers = normalizedMembers.filter(m => m.isActive && !m.isBanned).sort(sortByRole);
  const inactiveMembers = normalizedMembers.filter(m => !m.isActive && !m.isBanned).sort(sortByRole);
  
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="min-w-[350px] w-[90vw] sm:max-w-[600px] max-h-[85vh] overflow-hidden flex flex-col" data-admin-panel="true" data-is-owner={isCurrentUserOwner ? 'true' : 'false'}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Room Administration
          </DialogTitle>
          <DialogDescription>
            Manage users, moderators, and settings for this room.
          </DialogDescription>
        </DialogHeader>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="grid grid-cols-2 mb-4">
            <TabsTrigger value="members">Members</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>
          
          <TabsContent value="members" className="flex-1 overflow-hidden flex flex-col">
            <ScrollArea className="flex-1 custom-scrollbar overflow-y-auto h-[400px]" scrollHideDelay={300} type="always">
              <div className="space-y-4 pr-4 pb-4">
                <div className="rounded-md border border-green-500/30 bg-green-500/5 p-4">
                  <h3 className="text-sm font-medium mb-2 flex items-center text-green-500">
                    <Shield className="h-4 w-4 mr-1" />
                    Active Members
                    <Badge variant="outline" className="ml-2 border-green-500/30 text-green-500">{activeMembers.length}</Badge>
                  </h3>
                  {activeMembers.length > 0 ? (
                    <>
                      <p className="text-xs text-muted-foreground mb-2">
                        These users are currently in the room. {isCurrentUserOwner ? "Use the hammer icon to add/remove moderator status." : ""}
                      </p>
                      <div className="space-y-2">
                        {activeMembers.map((member) => (
                          <MemberItem 
                            key={member.userId} 
                            member={member}
                            canModify={canModifyMember(member)}
                            onToggleMod={() => handleToggleModerator(member.userId, member.isModerator)}
                            onToggleBan={() => handleToggleBan(member.userId, member.isBanned)}
                            onMute={(minutes) => handleMuteUser(member.userId, minutes)}
                            onUnmute={() => handleUnmuteUser(member.userId)}
                            isCurrentUserOwner={isCurrentUserOwner}
                          />
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">No active members found.</p>
                  )}
                </div>
                
                <div className="mt-4 rounded-md border border-orange-500/30 bg-orange-500/5 p-4">
                  <h3 className="text-sm font-medium mb-2 flex items-center text-orange-500">
                    <Shield className="h-4 w-4 mr-1" />
                    Inactive Members
                    <Badge variant="outline" className="ml-2 border-orange-500/30 text-orange-500">{inactiveMembers.length}</Badge>
                  </h3>
                  {inactiveMembers.length > 0 ? (
                    <>
                      <p className="text-xs text-muted-foreground mb-2">
                        These users have left the room but can return. {isCurrentUserOwner ? "Click the hammer icon to toggle moderator status." : ""}
                      </p>
                      <div className="space-y-2">
                        {inactiveMembers.map((member) => (
                          <MemberItem 
                            key={member.userId} 
                            member={member}
                            canModify={canModifyMember(member)}
                            onToggleMod={() => handleToggleModerator(member.userId, member.isModerator)}
                            onToggleBan={() => handleToggleBan(member.userId, member.isBanned)}
                            onMute={(minutes) => handleMuteUser(member.userId, minutes)}
                            onUnmute={() => handleUnmuteUser(member.userId)}
                            isCurrentUserOwner={isCurrentUserOwner}
                          />
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">No inactive members found.</p>
                  )}
                </div>
                
                <div className="mt-4 rounded-md border border-destructive/30 bg-destructive/5 p-4">
                  <h3 className="text-sm font-medium mb-2 flex items-center text-destructive">
                    <Ban className="h-4 w-4 mr-1" />
                    Banned Members
                    <Badge variant="outline" className="ml-2 border-destructive/30 text-destructive">{bannedMembers.length}</Badge>
                  </h3>
                  {bannedMembers.length > 0 ? (
                    <>
                      <p className="text-xs text-muted-foreground mb-2">
                        These users are banned from the room. Click the "Unban" button to restore their access.
                      </p>
                      <div className="space-y-2">
                        {bannedMembers.map((member) => (
                          <MemberItem 
                            key={member.userId} 
                            member={member}
                            canModify={canModifyMember(member)}
                            onToggleMod={() => handleToggleModerator(member.userId, member.isModerator)}
                            onToggleBan={() => handleToggleBan(member.userId, member.isBanned)}
                            onMute={(minutes) => handleMuteUser(member.userId, minutes)}
                            onUnmute={() => handleUnmuteUser(member.userId)}
                            isCurrentUserOwner={isCurrentUserOwner}
                          />
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">No banned members.</p>
                  )}
                </div>
              </div>
            </ScrollArea>
          </TabsContent>
          
          <TabsContent value="settings">
            <div className="space-y-4">
              <p className="text-sm">Room settings coming soon...</p>
            </div>
          </TabsContent>
        </Tabs>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface MemberItemProps {
  member: RoomMember;
  canModify: boolean;
  onToggleMod: () => void;
  onToggleBan: () => void;
  onMute: (minutes: number) => void;
  onUnmute?: () => void;
  isCurrentUserOwner: boolean;
}

function MemberItem({ member, canModify, onToggleMod, onToggleBan, onMute, onUnmute, isCurrentUserOwner }: MemberItemProps) {
  const [showMuteDialog, setShowMuteDialog] = useState(false);
  const [muteTime, setMuteTime] = useState("30");
  const { toast } = useToast();
  
  // Determine card style based on member status
  let cardClassNames = "flex items-center justify-between p-3 rounded-md border ";
  
  if (member.isBanned) {
    cardClassNames += "bg-destructive/5 border-destructive/30";
  } else if (member.isOwner) {
    cardClassNames += "bg-primary/5 border-primary/30";
  } else if (member.isModerator) {
    cardClassNames += "bg-blue-500/5 border-blue-500/30";
  } else if (member.isActive) {
    cardClassNames += "bg-green-500/5 border-green-500/30";
  } else {
    cardClassNames += "bg-secondary/20 border-secondary/30";
  }
  
  const handleMute = () => {
    // Convert the muteTime string to a number
    const minutesToMute = parseInt(muteTime, 10);
    onMute(minutesToMute);
    setShowMuteDialog(false);
  };
  
  return (
    <div className={cardClassNames}>
      <div className="flex items-center gap-2">
        <UserAvatar 
          username={member.user.displayName}
          avatarUrl={member.user.avatarUrl}
          size="small"
          status={member.isActive ? member.user.status : "offline"}
        />
        <div>
          <div className="text-sm font-medium flex items-center gap-1">
            {member.user.displayName}
            {member.isOwner && (
              <Badge variant="default" className="text-xs px-1 py-0 h-4 flex items-center gap-0.5">
                <Crown className="h-3 w-3" />
                Owner
              </Badge>
            )}
            {member.isModerator && !member.isOwner && (
              <Badge variant="outline" className="text-xs px-1 py-0 h-4 flex items-center gap-0.5 text-blue-500">
                <Hammer className="h-3 w-3" />
                Mod
              </Badge>
            )}
            {member.isBanned && (
              <Badge variant="destructive" className="text-xs px-1 py-0 h-4 flex items-center gap-0.5">
                <Ban className="h-3 w-3" />
                Banned
              </Badge>
            )}
            {member.isMuted && !member.isBanned && (
              <Badge variant="outline" className="text-xs px-1 py-0 h-4 flex items-center gap-0.5 text-orange-500 border-orange-500/30 whitespace-nowrap">
                <MessageSquareOff className="h-3 w-3" />
                Muted {member.muteEndTime ? `until ${new Date(member.muteEndTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}` : ''}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">@{member.user.username}</p>
        </div>
      </div>
      
      {canModify && (
        <div className="flex items-center gap-1">
          {!member.isBanned ? (
            <>
              {/* Only owner can modify mod status */}
              {isCurrentUserOwner && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={onToggleMod}
                      >
                        <Hammer className={`h-4 w-4 ${member.isModerator ? 'text-blue-500' : 'text-muted-foreground'}`} />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {member.isModerator ? 'Remove Moderator' : 'Make Moderator'}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={`h-8 w-8 hover:bg-destructive/10`}
                      onClick={onToggleBan}
                    >
                      <Ban className="h-4 w-4 text-destructive" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Ban User
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 hover:bg-orange-500/10"
                      onClick={member.isMuted ? (onUnmute ? onUnmute : undefined) : () => setShowMuteDialog(true)}
                    >
                      <MessageSquareOff className={`h-4 w-4 ${member.isMuted ? 'text-orange-500' : 'text-muted-foreground'}`} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {member.isMuted ? 'Unmute User' : 'Mute User'}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2 flex items-center gap-1 bg-green-500/10 hover:bg-green-500/20 text-green-500 border-green-500/30"
              title="Unban user"
              onClick={onToggleBan}
            >
              <Check className="h-4 w-4" />
              <span>Unban</span>
            </Button>
          )}
        </div>
      )}
      
      {/* Mute dialog */}
      <Dialog open={showMuteDialog} onOpenChange={setShowMuteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Mute {member.user.displayName}</DialogTitle>
            <DialogDescription>
              The user will be unable to send messages for the specified time.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col space-y-4 py-4">
            <div className="flex flex-col space-y-2">
              <Label htmlFor="muteTime">Mute Duration (minutes)</Label>
              <Select value={muteTime} onValueChange={setMuteTime}>
                <SelectTrigger>
                  <SelectValue placeholder="Select duration" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 minute</SelectItem>
                  <SelectItem value="5">5 minutes</SelectItem>
                  <SelectItem value="15">15 minutes</SelectItem>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="60">1 hour</SelectItem>
                  <SelectItem value="240">4 hours</SelectItem>
                  <SelectItem value="1440">1 day</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMuteDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleMute}>
              Mute User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}