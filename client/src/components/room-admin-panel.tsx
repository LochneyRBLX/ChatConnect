import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";
import { Room, User } from "@shared/schema";
import UserAvatar from "@/components/user-avatar";
import { Shield, ShieldAlert, UserX, UserMinus, Check, X } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface RoomMember {
  id: number;
  roomId: number;
  userId: number;
  isActive: boolean;
  joinedAt: string;
  isModerator: boolean;
  isOwner: boolean;
  isBanned: boolean;
  user: User;
}

interface RoomAdminPanelProps {
  roomId: number;
  currentUserId: number;
  open: boolean;
  onClose: () => void;
}

export default function RoomAdminPanel({
  roomId,
  currentUserId,
  open,
  onClose,
}: RoomAdminPanelProps) {
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch room members when the component mounts
  useEffect(() => {
    async function fetchMembers() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await apiRequest(
          "GET",
          `/api/rooms/${roomId}/members`
        );
        
        if (response.ok) {
          const data = await response.json();
          setMembers(data);
        } else {
          const errorData = await response.json();
          setError(errorData.message || "Failed to load room members");
          toast({
            title: "Error",
            description: errorData.message || "Failed to load room members",
            variant: "destructive",
          });
        }
      } catch (err) {
        console.error("Error fetching room members:", err);
        setError("Failed to load room members. Please try again.");
        toast({
          title: "Error",
          description: "Failed to load room members. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    }

    if (open) {
      fetchMembers();
    }
  }, [open, roomId]);

  // Check if the current user is a room owner
  const isCurrentUserOwner = members.some(
    (member) => member.userId === currentUserId && member.isOwner
  );

  // Check if the current user is a room moderator
  const isCurrentUserModerator = members.some(
    (member) => member.userId === currentUserId && (member.isModerator || member.isOwner)
  );

  // Handle making a user a moderator
  const handleToggleModerator = async (userId: number, currentStatus: boolean) => {
    try {
      const response = await apiRequest(
        "PATCH",
        `/api/rooms/${roomId}/members/${userId}`,
        { isModerator: !currentStatus }
      );

      if (response.ok) {
        // Update the local state
        setMembers((prevMembers) =>
          prevMembers.map((member) =>
            member.userId === userId
              ? { ...member, isModerator: !currentStatus }
              : member
          )
        );

        toast({
          title: "Success",
          description: `User ${currentStatus ? "removed as" : "made"} moderator`,
        });

        // Invalidate relevant queries
        queryClient.invalidateQueries([`/api/rooms/${roomId}`]);
        queryClient.invalidateQueries([`/api/rooms/${roomId}/members`]);
      } else {
        const errorData = await response.json();
        toast({
          title: "Error",
          description: errorData.message || "Failed to update moderator status",
          variant: "destructive",
        });
      }
    } catch (err) {
      console.error("Error updating moderator status:", err);
      toast({
        title: "Error",
        description: "Failed to update moderator status. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handle banning a user from the room
  const handleToggleBan = async (userId: number, currentStatus: boolean) => {
    try {
      const response = await apiRequest(
        "PATCH",
        `/api/rooms/${roomId}/members/${userId}`,
        { isBanned: !currentStatus }
      );

      if (response.ok) {
        // Update the local state
        setMembers((prevMembers) =>
          prevMembers.map((member) =>
            member.userId === userId
              ? { ...member, isBanned: !currentStatus }
              : member
          )
        );

        toast({
          title: "Success",
          description: `User ${currentStatus ? "unbanned" : "banned"} from room`,
        });

        // Invalidate relevant queries
        queryClient.invalidateQueries([`/api/rooms/${roomId}`]);
        queryClient.invalidateQueries([`/api/rooms/${roomId}/members`]);
      } else {
        const errorData = await response.json();
        toast({
          title: "Error",
          description: errorData.message || "Failed to update ban status",
          variant: "destructive",
        });
      }
    } catch (err) {
      console.error("Error updating ban status:", err);
      toast({
        title: "Error",
        description: "Failed to update ban status. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handle kicking a user from the room
  const handleKickUser = async (userId: number) => {
    try {
      const response = await apiRequest(
        "DELETE",
        `/api/rooms/${roomId}/members/${userId}`
      );

      if (response.ok) {
        // Update the local state
        setMembers((prevMembers) =>
          prevMembers.filter((member) => member.userId !== userId)
        );

        toast({
          title: "Success",
          description: "User has been removed from the room",
        });

        // Invalidate relevant queries
        queryClient.invalidateQueries([`/api/rooms/${roomId}`]);
        queryClient.invalidateQueries([`/api/rooms/${roomId}/members`]);
      } else {
        const errorData = await response.json();
        toast({
          title: "Error",
          description: errorData.message || "Failed to remove user from room",
          variant: "destructive",
        });
      }
    } catch (err) {
      console.error("Error removing user from room:", err);
      toast({
        title: "Error",
        description: "Failed to remove user from room. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Room Administration</DialogTitle>
          <DialogDescription>
            Manage members, moderators, and banned users for this room.
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <div className="text-center py-8 text-red-500">{error}</div>
        ) : isLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2"></div>
            <p>Loading room members...</p>
          </div>
        ) : (
          <ScrollArea className="flex-grow overflow-auto max-h-[60vh]">
            <div className="space-y-6">
              {/* Room Owner Section */}
              <div>
                <h3 className="font-medium mb-2 flex items-center">
                  <ShieldAlert className="mr-2 h-4 w-4 text-rose-500" />
                  Room Owner
                </h3>
                {members
                  .filter((member) => member.isOwner)
                  .map((member) => (
                    <div
                      key={member.userId}
                      className="flex items-center justify-between py-2 px-4 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
                    >
                      <div className="flex items-center space-x-3">
                        <UserAvatar
                          username={member.user.displayName}
                          avatarUrl={member.user.avatarUrl}
                          size="small"
                        />
                        <div>
                          <p className="font-medium">
                            {member.user.displayName}
                            <span className="text-xs text-gray-500 ml-1">
                              @{member.user.username}
                            </span>
                          </p>
                          <div className="flex items-center space-x-2 text-xs text-gray-500">
                            <Badge variant="outline" className="bg-rose-50 text-rose-500 dark:bg-rose-900/20 dark:text-rose-300 border-rose-200 dark:border-rose-800">
                              Owner
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>

              <Separator />

              {/* Moderators Section */}
              <div>
                <h3 className="font-medium mb-2 flex items-center">
                  <Shield className="mr-2 h-4 w-4 text-amber-500" />
                  Moderators
                </h3>
                {members.filter(
                  (member) => member.isModerator && !member.isOwner
                ).length === 0 ? (
                  <p className="text-sm text-gray-500 italic px-4">
                    No moderators assigned yet.
                  </p>
                ) : (
                  members
                    .filter((member) => member.isModerator && !member.isOwner)
                    .map((member) => (
                      <div
                        key={member.userId}
                        className="flex items-center justify-between py-2 px-4 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
                      >
                        <div className="flex items-center space-x-3">
                          <UserAvatar
                            username={member.user.displayName}
                            avatarUrl={member.user.avatarUrl}
                            size="small"
                          />
                          <div>
                            <p className="font-medium">
                              {member.user.displayName}
                              <span className="text-xs text-gray-500 ml-1">
                                @{member.user.username}
                              </span>
                            </p>
                            <div className="flex items-center space-x-2 text-xs text-gray-500">
                              <Badge variant="outline" className="bg-amber-50 text-amber-500 dark:bg-amber-900/20 dark:text-amber-300 border-amber-200 dark:border-amber-800">
                                Moderator
                              </Badge>
                            </div>
                          </div>
                        </div>
                        {isCurrentUserOwner && (
                          <div className="flex items-center space-x-2">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      handleToggleModerator(
                                        member.userId,
                                        true
                                      )
                                    }
                                  >
                                    <Shield className="h-4 w-4 text-amber-500" />
                                    <X className="h-3 w-3 text-red-500" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Remove moderator</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        )}
                      </div>
                    ))
                )}
              </div>

              <Separator />

              {/* Regular Members Section */}
              <div>
                <h3 className="font-medium mb-2">Regular Members</h3>
                {members.filter(
                  (member) => !member.isModerator && !member.isOwner && !member.isBanned
                ).length === 0 ? (
                  <p className="text-sm text-gray-500 italic px-4">
                    No regular members in this room.
                  </p>
                ) : (
                  members
                    .filter(
                      (member) => !member.isModerator && !member.isOwner && !member.isBanned
                    )
                    .map((member) => (
                      <div
                        key={member.userId}
                        className="flex items-center justify-between py-2 px-4 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
                      >
                        <div className="flex items-center space-x-3">
                          <UserAvatar
                            username={member.user.displayName}
                            avatarUrl={member.user.avatarUrl}
                            size="small"
                          />
                          <div>
                            <p className="font-medium">
                              {member.user.displayName}
                              <span className="text-xs text-gray-500 ml-1">
                                @{member.user.username}
                              </span>
                            </p>
                            <div className="flex items-center space-x-2 text-xs text-gray-500">
                              <span>
                                Joined{" "}
                                {new Date(member.joinedAt).toLocaleDateString()}
                              </span>
                              {member.isActive && (
                                <Badge variant="outline" className="bg-green-50 text-green-500 dark:bg-green-900/20 dark:text-green-300 border-green-200 dark:border-green-800">
                                  Online
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        {isCurrentUserModerator && (
                          <div className="flex items-center space-x-2">
                            {isCurrentUserOwner && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        handleToggleModerator(
                                          member.userId,
                                          false
                                        )
                                      }
                                    >
                                      <Shield className="h-4 w-4 text-amber-500" />
                                      <Check className="h-3 w-3 text-green-500" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Make moderator</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      handleToggleBan(member.userId, false)
                                    }
                                  >
                                    <UserX className="h-4 w-4 text-red-500" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Ban user</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleKickUser(member.userId)}
                                  >
                                    <UserMinus className="h-4 w-4 text-orange-500" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Kick user</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        )}
                      </div>
                    ))
                )}
              </div>

              {/* Banned Members Section */}
              {isCurrentUserModerator && (
                <>
                  <Separator />
                  <div>
                    <h3 className="font-medium mb-2 flex items-center">
                      <UserX className="mr-2 h-4 w-4 text-red-500" />
                      Banned Users
                    </h3>
                    {members.filter((member) => member.isBanned).length === 0 ? (
                      <p className="text-sm text-gray-500 italic px-4">
                        No banned users.
                      </p>
                    ) : (
                      members
                        .filter((member) => member.isBanned)
                        .map((member) => (
                          <div
                            key={member.userId}
                            className="flex items-center justify-between py-2 px-4 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
                          >
                            <div className="flex items-center space-x-3">
                              <UserAvatar
                                username={member.user.displayName}
                                avatarUrl={member.user.avatarUrl}
                                size="small"
                              />
                              <div>
                                <p className="font-medium">
                                  {member.user.displayName}
                                  <span className="text-xs text-gray-500 ml-1">
                                    @{member.user.username}
                                  </span>
                                </p>
                                <div className="flex items-center space-x-2 text-xs text-gray-500">
                                  <Badge variant="outline" className="bg-red-50 text-red-500 dark:bg-red-900/20 dark:text-red-300 border-red-200 dark:border-red-800">
                                    Banned
                                  </Badge>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        handleToggleBan(member.userId, true)
                                      }
                                    >
                                      <UserX className="h-4 w-4 text-red-500" />
                                      <X className="h-3 w-3 text-red-500" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Unban user</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                </>
              )}
            </div>
          </ScrollArea>
        )}

        <DialogFooter className="mt-6">
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}