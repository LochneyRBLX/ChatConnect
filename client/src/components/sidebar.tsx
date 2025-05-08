import { Button } from "@/components/ui/button";
import { Room, DirectConversation } from "@shared/schema";
import { Link, useLocation } from "wouter";
import { format, isToday, isYesterday } from "date-fns";
import { User } from "@shared/schema";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import ThemeSelector from "@/components/theme-selector";
import StatusSelector from "@/components/status-selector";
import UserAvatar from "@/components/user-avatar";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { MessageSquare, Users, UserPlus } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { RoomWithDetails } from "@shared/schema";

interface SidebarProps {
  rooms: RoomWithDetails[];
  onCreateRoom: () => void;
  onJoinRoom: () => void;
  currentUser: Omit<User, "password">;
  onLogout: () => void;
  activeRoomId?: number;
  activeDmUserId?: number;
  onStartDirectMessage?: () => void;
}

export default function Sidebar({
  rooms,
  onCreateRoom,
  onJoinRoom,
  currentUser,
  onLogout,
  activeRoomId,
  activeDmUserId,
  onStartDirectMessage
}: SidebarProps) {
  const [location] = useLocation();

  const [activeTab, setActiveTab] = useState<string>("rooms");
  
  // Fetch direct message conversations
  const {
    data: conversations = [],
    isLoading: isLoadingConversations,
  } = useQuery<DirectConversation[]>({
    queryKey: ["/api/direct-messages/conversations"],
  });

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
          <Link href="/profile" className="flex items-center space-x-3 group relative bg-gray-100 dark:bg-gray-700/50 p-2 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20">
            <div className="relative">
              <UserAvatar username={currentUser.displayName} avatarUrl={currentUser.avatarUrl} />
              <div className={`absolute bottom-0 right-0 w-3 h-3 ${
                currentUser.status === 'ONLINE' ? 'status-online' :
                currentUser.status === 'AWAY' ? 'status-away' :
                currentUser.status === 'BUSY' ? 'status-busy' :
                'status-offline'
              } rounded-full border-2 border-white dark:border-gray-800`}></div>
            </div>
            <div className="group-hover:text-primary transition-colors">
              <p className="font-medium text-sm flex items-center gap-1">
                {currentUser.displayName}
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-gray-400 group-hover:text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </p>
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
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 bg-black/5 dark:bg-white/5 rounded-lg transition-opacity">
              <span className="text-xs font-medium text-primary">Edit Profile</span>
            </div>
          </Link>
          <StatusSelector />
        </div>
      </div>

      {/* Tabs for Rooms and Direct Messages */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <Tabs defaultValue="rooms" value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full rounded-none border-b border-gray-200 dark:border-gray-700">
            <TabsTrigger
              value="rooms"
              className="flex-1 data-[state=active]:bg-transparent"
            >
              <Users className="h-4 w-4 mr-2" />
              Rooms
            </TabsTrigger>
            <TabsTrigger
              value="direct"
              className="flex-1 data-[state=active]:bg-transparent"
            >
              <MessageSquare className="h-4 w-4 mr-2" />
              Messages
            </TabsTrigger>
            <TabsTrigger
              value="friends"
              className="flex-1 data-[state=active]:bg-transparent"
            >
              <UserPlus className="h-4 w-4 mr-2" />
              Friends
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      
      <ScrollArea className="flex-1">
        {activeTab === "rooms" ? (
          <div className="p-3 space-y-1">
            <div className="flex justify-between items-center px-2 mb-2">
              <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Your Rooms</div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-6 w-6"
                onClick={onCreateRoom}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
              </Button>
            </div>
            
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
        ) : activeTab === "direct" ? (
          <div className="p-3 space-y-1">
            <div className="flex justify-between items-center px-2 mb-2">
              <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Direct Messages</div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-6 w-6"
                onClick={onStartDirectMessage}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
              </Button>
            </div>
            
            {isLoadingConversations ? (
              <div className="flex items-center justify-center py-4">
                <svg className="animate-spin h-5 w-5 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
            ) : conversations.length === 0 ? (
              <div className="px-2 py-3 text-sm text-gray-500 dark:text-gray-400">
                No conversations yet. Start a new message!
              </div>
            ) : (
              conversations.map((conversation) => {
                const isActive = activeDmUserId === conversation.userId || location === `/dm/${conversation.userId}`;
                return (
                  <Link key={conversation.userId} href={`/dm/${conversation.userId}`}>
                    <div 
                      className={`
                        group rounded-lg px-3 py-2 flex items-center space-x-3 cursor-pointer
                        ${isActive 
                          ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400' 
                          : 'hover:bg-gray-100 dark:hover:bg-gray-700/50'}
                      `}
                    >
                      <div className="relative flex-shrink-0">
                        <UserAvatar username={conversation.username} size="default" />
                        <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 ${
                          conversation.status === 'ONLINE' ? 'status-online' :
                          conversation.status === 'AWAY' ? 'status-away' :
                          conversation.status === 'BUSY' ? 'status-busy' :
                          'status-offline'
                        } rounded-full border-2 border-white dark:border-gray-800`}></div>
                        {conversation.unreadCount > 0 && (
                          <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-400 rounded-full text-[10px] text-white flex items-center justify-center">
                            {conversation.unreadCount}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{conversation.displayName}</p>
                        {conversation.lastMessage ? (
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            {conversation.lastMessage.senderId === currentUser.id ? 'You: ' : ''}
                            {conversation.lastMessage.content}
                          </p>
                        ) : (
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            No messages yet
                          </p>
                        )}
                      </div>
                      {conversation.lastMessage && (
                        <div className="text-[10px] text-gray-500 dark:text-gray-400 flex-shrink-0">
                          {formatTime(new Date(conversation.lastMessage.createdAt))}
                        </div>
                      )}
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        ) : (
          <div className="p-3 space-y-1">
            <div className="flex justify-between items-center px-2 mb-2">
              <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Friends</div>
            </div>
            <Link href="/friends">
              <div className="rounded-lg px-3 py-2 flex items-center space-x-3 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700/50">
                <div className="w-9 h-9 rounded-full bg-primary-100 dark:bg-primary-900 text-primary-600 dark:text-primary-300 flex items-center justify-center">
                  <UserPlus className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <p className="font-medium">Manage Friends</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    View all friends and requests
                  </p>
                </div>
              </div>
            </Link>
          </div>
        )}
      </ScrollArea>

      {/* Bottom Tab Navigation */}
      <div className="border-t border-gray-200 dark:border-gray-700">
        <div className="grid grid-cols-4 w-full">
          <button 
            className={`py-3 flex flex-col items-center justify-center space-y-1 text-xs font-medium transition-colors ${
              activeTab === 'rooms' ? 'text-primary-600 dark:text-primary-400 border-t-2 border-primary-500' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
            onClick={() => setActiveTab('rooms')}
          >
            <Users className="h-5 w-5" />
            <span>Rooms</span>
          </button>
          
          <button 
            className={`py-3 flex flex-col items-center justify-center space-y-1 text-xs font-medium transition-colors ${
              activeTab === 'direct' ? 'text-primary-600 dark:text-primary-400 border-t-2 border-primary-500' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
            onClick={() => setActiveTab('direct')}
          >
            <MessageSquare className="h-5 w-5" />
            <span>Messages</span>
          </button>
          
          <button 
            className={`py-3 flex flex-col items-center justify-center space-y-1 text-xs font-medium transition-colors ${
              activeTab === 'friends' ? 'text-primary-600 dark:text-primary-400 border-t-2 border-primary-500' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
            onClick={() => setActiveTab('friends')}
          >
            <UserPlus className="h-5 w-5" />
            <span>Friends</span>
          </button>
          
          <Link href="/profile" className="py-3 flex flex-col items-center justify-center space-y-1 text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
            <div className="relative">
              <UserAvatar username={currentUser.displayName} avatarUrl={currentUser.avatarUrl} size="xs" />
              <div className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 ${
                currentUser.status === 'ONLINE' ? 'status-online' :
                currentUser.status === 'AWAY' ? 'status-away' :
                currentUser.status === 'BUSY' ? 'status-busy' :
                'status-offline'
              } rounded-full border-2 border-white dark:border-gray-800`}></div>
            </div>
            <span>Profile</span>
          </Link>
        </div>
      </div>
      
      {/* Action buttons */}
      <div className="p-3 space-y-2">
        {activeTab === 'rooms' && (
          <>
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
          </>
        )}
        
        {activeTab === 'direct' && (
          <Button 
            className="w-full flex items-center justify-center gap-2"
            onClick={onStartDirectMessage}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            New Message
          </Button>
        )}
        
        <Separator className="my-2" />
        <Button 
          variant="ghost" 
          size="sm"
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
