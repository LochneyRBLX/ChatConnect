import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Room, User, RoomWithDetails } from "@shared/schema";
import { useEffect } from "react";
import { Loader2, ArrowLeft, Shield, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSocket } from "@/hooks/use-socket";
import { useAuth } from "@/hooks/use-auth";
import ChatWindow from "@/components/chat-window";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import UserAvatar from "@/components/user-avatar";
import InviteModal from "@/components/invite-modal";
import RoomAdminPanel from "@/components/room-admin-panel";
import OnlineUsers from "@/components/online-users";
import { useState } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function ChatRoomPage() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { user, logoutMutation } = useAuth();
  const { joinRoom, leaveRoom, activeMembers } = useSocket();
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showMobileMembers, setShowMobileMembers] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  
  const roomId = parseInt(id);

  const {
    data: roomsData = [],
    isLoading: roomsLoading,
  } = useQuery<Room[]>({
    queryKey: ["/api/rooms"],
  });
  
  // Convert Room[] to RoomWithDetails[] for sidebar compatibility
  const rooms: RoomWithDetails[] = roomsData.map(room => ({
    ...room,
    memberCount: 0,
    unreadCount: 0
  }));

  const {
    data: room,
    isLoading,
    isError,
  } = useQuery<Room>({
    queryKey: [`/api/rooms/${roomId}`],
    retry: 1,
    enabled: !isNaN(roomId),
  });

  // Join the room via socket when the component mounts
  useEffect(() => {
    if (roomId && !isNaN(roomId)) {
      joinRoom(roomId);
    }

    // Leave the room when the component unmounts
    return () => {
      leaveRoom();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  const handleBackToRooms = () => {
    navigate("/");
  };

  const handleLogout = () => {
    leaveRoom();
    logoutMutation.mutate();
  };

  if (isLoading || roomsLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Loading room...</span>
      </div>
    );
  }

  if (isError || !room) {
    return (
      <div className="flex items-center justify-center flex-col h-screen">
        <h1 className="text-2xl font-bold mb-4">Room not found</h1>
        <p className="mb-6">This room doesn't exist or you don't have access to it.</p>
        <Button onClick={handleBackToRooms}>Back to Rooms</Button>
      </div>
    );
  }

  return (
    <div className="app-container">
      <div className="min-h-screen bg-[#e7e7e7] text-[#333] dark:bg-[#17191d] dark:text-[#ddd]">
        {/* Main content */}
        <main className="flex min-h-screen w-full flex-col bg-[#e7e7e7] dark:bg-[#17191d]">
          <header className="sticky top-0 z-30 flex h-11 shrink-0 items-center justify-between border-b border-[#174f82] bg-[#286090] px-5 text-white shadow-sm"><div className="flex items-center gap-5"><button onClick={() => navigate("/")} className="text-lg font-black tracking-tight">CHATCONNECT</button><nav className="hidden items-center gap-4 text-xs font-bold sm:flex"><a href="/" className="opacity-80 hover:opacity-100">HOME</a><a href="/friends" className="opacity-80 hover:opacity-100">FRIENDS</a><a href="/profile" className="opacity-80 hover:opacity-100">PROFILE</a></nav></div><span className="text-xs">COMMUNITY</span></header>
          {/* Room header */}
          <header className="bg-white dark:bg-[#22262d] border-b border-[#c4c4c4] dark:border-[#343b44] px-4 py-3 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <Button variant="ghost" size="icon" onClick={handleBackToRooms} title="Back to Home">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleBackToRooms}
                  className="hidden md:flex items-center gap-1"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                    <polyline points="9 22 9 12 15 12 15 22"></polyline>
                  </svg>
                  Home
                </Button>
              </div>
              
              <div>
                <h2 className="text-lg font-semibold flex items-center">
                  {room.name}
                  <Badge variant="outline" className="ml-2">
                    {activeMembers.length} online
                  </Badge>
                </h2>
                {room.description && (
                  <p className="text-sm text-[#777] dark:text-[#aaa] hidden sm:block">
                    {room.description}
                  </p>
                )}
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              {/* Admin Panel Button (desktop) - For room owner and moderators */}
              {activeMembers.some(m => m.userId === user?.id && (m.isOwner || m.isModerator)) && (
                <Button
                  variant="outline"
                  size="sm"
                  className="hidden md:flex items-center gap-1"
                  onClick={() => setShowAdminPanel(true)}
                >
                  <Shield className="h-4 w-4" />
                  Admin Panel
                </Button>
              )}
              
              {/* Admin Panel Button (mobile) - For room owner and moderators */}
              {activeMembers.some(m => m.userId === user?.id && (m.isOwner || m.isModerator)) && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  onClick={() => setShowAdminPanel(true)}
                  title="Admin Panel"
                >
                  <Shield className="h-5 w-5" />
                </Button>
              )}
              
              {/* Invite Button (desktop) */}
              <Button 
                variant="outline"
                size="sm"
                className="hidden md:flex items-center gap-1"
                onClick={() => setShowInviteModal(true)}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                Invite
              </Button>
              
              {/* Invite Button (mobile) */}
              <Button 
                variant="ghost" 
                size="icon"
                className="md:hidden"
                onClick={() => setShowInviteModal(true)}
                title="Invite"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
              </Button>
              
              {/* Members Button (mobile) */}
              <Button 
                variant="ghost" 
                size="icon"
                className="md:hidden"
                onClick={() => setShowMobileMembers(!showMobileMembers)}
                title="Show Members"
              >
                <Users className="h-5 w-5" />
              </Button>
            </div>
          </header>
          
          {/* Chat content area - improved layout structure to fix void */}
          <div className="flex flex-1 min-h-0 overflow-hidden">
            {/* Main chat window */}
            <div className="flex-1 flex flex-col min-h-0 chat-container">
              <ChatWindow roomName={room.name} currentUser={user as Omit<User, "password">} />
            </div>
            
            {/* Mobile members panel (overlay) */}
            {showMobileMembers && (
              <div className="fixed inset-0 z-50 md:hidden bg-black bg-opacity-50 flex justify-end" onClick={() => setShowMobileMembers(false)}>
                <div className="w-3/4 max-w-[320px] h-full bg-white dark:bg-gray-800" onClick={(e) => e.stopPropagation()}>
                  <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <h3 className="font-medium">Online Users</h3>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => setShowMobileMembers(false)}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </Button>
                  </div>
                  <OnlineUsers 
                    activeMembers={activeMembers} 
                    currentUserId={user?.id || 0} 
                  />
                  
                  <Separator />
                  
                  <div className="p-4">
                    <h3 className="font-medium mb-2">Room Info</h3>
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Created by:</span>{" "}
                        <span className="font-medium">Admin</span>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Privacy:</span>{" "}
                        <span className="font-medium">{room.isPrivate ? "Private" : "Public"}</span>
                      </div>
                      <div className="pt-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full"
                          onClick={() => setShowInviteModal(true)}
                        >
                          Invite Others
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {/* Desktop online users sidebar */}
            <div className="hidden md:block w-64 border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-y-auto">
              <OnlineUsers 
                activeMembers={activeMembers} 
                currentUserId={user?.id || 0} 
              />
            </div>
          </div>
        </main>
      </div>

      {showInviteModal && (
        <InviteModal
          room={room}
          onClose={() => setShowInviteModal(false)}
        />
      )}
      
      {showAdminPanel && (
        <RoomAdminPanel
          roomId={roomId}
          currentUserId={user?.id || 0}
          open={showAdminPanel}
          onClose={() => setShowAdminPanel(false)}
          initialMembers={activeMembers || []} // Pass active members from WebSocket
        />
      )}
    </div>
  );
}
