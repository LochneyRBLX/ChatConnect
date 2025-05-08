import { Button } from "@/components/ui/button";
import { Room } from "@shared/schema";
import { Link, useLocation } from "wouter";
import { format, isToday, isYesterday } from "date-fns";
import { User } from "@shared/schema";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import ThemeSelector from "@/components/theme-selector";
import StatusSelector from "@/components/status-selector";
import UserAvatar from "@/components/user-avatar";

import { RoomWithDetails } from "@shared/schema";

interface SidebarProps {
  rooms: RoomWithDetails[];
  onCreateRoom: () => void;
  onJoinRoom: () => void;
  currentUser: Omit<User, "password">;
  onLogout: () => void;
  activeRoomId?: number;
}

export default function Sidebar({
  rooms,
  onCreateRoom,
  onJoinRoom,
  currentUser,
  onLogout,
  activeRoomId
}: SidebarProps) {
  const [location] = useLocation();

  const formatTime = (date: Date) => {
    if (isToday(date)) {
      return format(date, 'h:mm a');
    } else if (isYesterday(date)) {
      return 'Yesterday';
    } else {
      return format(date, 'MMM d');
    }
  };

  return (
    <div className="w-64 flex flex-col h-full bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700">
      {/* Logo and App name */}
      <div className="px-4 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center text-white">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <h1 className="text-xl font-semibold">ChillZone</h1>
        </div>
        <div>
          <ThemeSelector />
        </div>
      </div>

      {/* User Profile */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex flex-col space-y-3">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <UserAvatar username={currentUser.displayName} />
              <div className={`absolute bottom-0 right-0 w-3 h-3 ${
                currentUser.status === 'ONLINE' ? 'status-online' :
                currentUser.status === 'AWAY' ? 'status-away' :
                currentUser.status === 'BUSY' ? 'status-busy' :
                'status-offline'
              } rounded-full border-2 border-white dark:border-gray-800`}></div>
            </div>
            <div>
              <p className="font-medium text-sm">{currentUser.displayName}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                {currentUser.statusMessage || (
                  <>
                    <span className={`inline-block w-2 h-2 ${
                      currentUser.status === 'ONLINE' ? 'status-online' :
                      currentUser.status === 'AWAY' ? 'status-away' :
                      currentUser.status === 'BUSY' ? 'status-busy' :
                      'status-offline'
                    } rounded-full`}></span>
                    {currentUser.status === 'ONLINE' ? 'Online' : 
                     currentUser.status === 'AWAY' ? 'Away' : 
                     currentUser.status === 'BUSY' ? 'Busy' : 'Offline'}
                  </>
                )}
              </p>
            </div>
          </div>
          <StatusSelector />
        </div>
      </div>

      {/* Rooms list */}
      <ScrollArea className="flex-1">
        <div className="p-3 space-y-1">
          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase px-2 mb-2">Your Rooms</div>
          
          {rooms.length === 0 ? (
            <div className="px-2 py-3 text-sm text-gray-500 dark:text-gray-400">
              No rooms yet. Create one to get started!
            </div>
          ) : (
            rooms.map((room) => {
              const isActive = activeRoomId === room.id || location === `/room/${room.id}`;
              return (
                <Link key={room.id} href={`/room/${room.id}`}>
                  <div 
                    className={`
                      group rounded-lg px-3 py-2 flex items-center space-x-3 cursor-pointer
                      ${isActive 
                        ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400' 
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700/50'}
                    `}
                  >
                    <div className="relative flex-shrink-0">
                      <div className={`
                        w-9 h-9 rounded-full flex items-center justify-center
                        ${isActive
                          ? 'bg-primary-200 dark:bg-primary-800 text-primary-600 dark:text-primary-300'
                          : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}
                      `}>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                        </svg>
                      </div>
                      {room.unreadCount > 0 && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-400 rounded-full text-[10px] text-white flex items-center justify-center">
                          {room.unreadCount}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{room.name}</p>
                      {room.lastMessage ? (
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          {room.lastMessage.username}: {room.lastMessage.content}
                        </p>
                      ) : (
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          No messages yet
                        </p>
                      )}
                    </div>
                    {room.lastMessage && (
                      <div className="text-[10px] text-gray-500 dark:text-gray-400 flex-shrink-0">
                        {formatTime(new Date(room.lastMessage.createdAt))}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </ScrollArea>

      {/* Action buttons */}
      <div className="border-t border-gray-200 dark:border-gray-700 p-4 space-y-2">
        <Button 
          className="w-full flex items-center justify-center gap-2"
          onClick={onCreateRoom}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Create New Room
        </Button>
        <Button 
          variant="outline" 
          className="w-full flex items-center justify-center gap-2"
          onClick={onJoinRoom}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
          </svg>
          Join via Invite
        </Button>
        <Separator className="my-2" />
        <Button 
          variant="ghost" 
          className="w-full flex items-center justify-center gap-2 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10"
          onClick={onLogout}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <polyline points="16 17 21 12 16 7"></polyline>
            <line x1="21" y1="12" x2="9" y2="12"></line>
          </svg>
          Sign Out
        </Button>
      </div>
    </div>
  );
}
