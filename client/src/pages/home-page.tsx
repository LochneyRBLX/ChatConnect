import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RoomWithDetails } from "@shared/schema";
import { Link, useLocation } from "wouter";
import { Loader2, Plus, Link as LinkIcon, MessageSquare } from "lucide-react";
import { format, isToday, isYesterday } from "date-fns";
import { Separator } from "@/components/ui/separator";
import CreateRoomModal from "@/components/create-room-modal";
import JoinRoomModal from "@/components/join-room-modal";
import StartDmModal from "@/components/start-dm-modal";
import Sidebar from "@/components/sidebar";
import UserAvatar from "@/components/user-avatar";
import ThemeToggle from "@/components/theme-toggle";

export default function HomePage() {
  const { user, logoutMutation } = useAuth();
  const [, navigate] = useLocation();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showStartDmModal, setShowStartDmModal] = useState(false);

  const {
    data: rooms = [],
    isLoading,
    isError,
    refetch
  } = useQuery<RoomWithDetails[]>({
    queryKey: ["/api/rooms"],
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const formatTime = (date: Date) => {
    if (isToday(date)) {
      return format(date, 'h:mm a');
    } else if (isYesterday(date)) {
      return 'Yesterday';
    } else {
      return format(date, 'MMM d');
    }
  };

  const handleCreateRoomSuccess = () => {
    setShowCreateModal(false);
    refetch();
  };

  const handleJoinRoomSuccess = (roomId: number) => {
    setShowJoinModal(false);
    refetch();
    navigate(`/room/${roomId}`);
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar for larger screens */}
      <div className="hidden md:block">
        <Sidebar 
          rooms={rooms}
          onCreateRoom={() => setShowCreateModal(true)}
          onJoinRoom={() => setShowJoinModal(true)}
          currentUser={user!}
          onLogout={handleLogout}
          onStartDirectMessage={() => setShowStartDmModal(true)}
        />
      </div>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
        {/* Mobile header */}
        <header className="md:hidden bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-7 h-7 bg-primary-500 rounded-md flex items-center justify-center text-white">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
            </div>
            <h1 className="text-lg font-semibold">ChillZone</h1>
          </div>
          
          <div className="flex items-center space-x-2">
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </Button>
          </div>
        </header>
        
        {/* Welcome header */}
        <div className="bg-white dark:bg-gray-800 p-6 border-b border-gray-200 dark:border-gray-700">
          <h1 className="text-2xl font-bold mb-2">Welcome, {user?.displayName}!</h1>
          <p className="text-gray-600 dark:text-gray-400">Join a room or create a new one to start chatting.</p>
        </div>
        
        {/* Room list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="ml-2">Loading your rooms...</span>
            </div>
          ) : isError ? (
            <div className="text-center text-red-500 p-4">
              Failed to load rooms. Please try again.
            </div>
          ) : rooms.length === 0 ? (
            <div className="text-center p-8 border border-dashed border-gray-300 dark:border-gray-700 rounded-lg">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full mx-auto flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
              </div>
              <h3 className="text-lg font-medium mb-2">No Rooms Yet</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-4">
                Create a new room or join an existing one with an invite code.
              </p>
              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <Button onClick={() => setShowCreateModal(true)}>
                  <Plus className="mr-2 h-4 w-4" /> Create Room
                </Button>
                <Button variant="outline" onClick={() => setShowJoinModal(true)}>
                  <LinkIcon className="mr-2 h-4 w-4" /> Join via Invite
                </Button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="text-lg font-semibold px-2 mb-2">Your Rooms</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {rooms.map((room) => (
                  <Link key={room.id} href={`/room/${room.id}`}>
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md transition-shadow cursor-pointer">
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="font-medium text-lg truncate">{room.name}</h3>
                        {room.unreadCount > 0 && (
                          <div className="bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-xs font-medium px-2 py-1 rounded-full">
                            {room.unreadCount}
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                          <circle cx="9" cy="7" r="4"/>
                          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                        </svg>
                        <span>{room.memberCount} members</span>
                      </div>
                      
                      <Separator className="mb-3" />
                      
                      {room.lastMessage ? (
                        <div className="flex justify-between items-start">
                          <div className="flex items-start space-x-2 overflow-hidden">
                            <UserAvatar username={room.lastMessage.username} size="small" />
                            <div className="overflow-hidden">
                              <p className="text-xs font-medium">{room.lastMessage.username}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                {room.lastMessage.content}
                              </p>
                            </div>
                          </div>
                          <div className="text-xs text-gray-400 flex-shrink-0 mt-1">
                            {formatTime(new Date(room.lastMessage.createdAt))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-sm text-gray-400">No messages yet</div>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
        
        {/* Mobile action buttons */}
        <div className="md:hidden sticky bottom-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-4 flex gap-2">
          <Button className="flex-1" onClick={() => setShowCreateModal(true)}>
            <Plus className="mr-2 h-4 w-4" /> Create Room
          </Button>
          <Button variant="outline" className="flex-1" onClick={() => setShowJoinModal(true)}>
            <LinkIcon className="mr-2 h-4 w-4" /> Join Room
          </Button>
          <Button variant="secondary" className="flex-1" onClick={() => setShowStartDmModal(true)}>
            <MessageSquare className="mr-2 h-4 w-4" /> Message
          </Button>
        </div>
      </main>

      {showCreateModal && (
        <CreateRoomModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={handleCreateRoomSuccess}
        />
      )}

      {showJoinModal && (
        <JoinRoomModal
          onClose={() => setShowJoinModal(false)}
          onSuccess={handleJoinRoomSuccess}
        />
      )}
      
      {showStartDmModal && (
        <StartDmModal
          onClose={() => setShowStartDmModal(false)}
          onSuccess={(userId) => {
            setShowStartDmModal(false);
            navigate(`/dm/${userId}`);
          }}
        />
      )}
    </div>
  );
}
