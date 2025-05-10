import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Search, MessageSquare, Users } from 'lucide-react';
import { MessageWithUser, Room } from '@shared/schema';
import { useQuery } from '@tanstack/react-query';
import { useSocket } from '@/hooks/use-socket';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import UserAvatar from '@/components/user-avatar';
import { useLocation } from 'wouter';

interface ForwardMessageModalProps {
  message: MessageWithUser | null;
  isOpen: boolean;
  onClose: () => void;
}

// Type for direct message user
interface DirectMessageUser {
  id: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

// Type for direct message conversation
interface DirectConversation {
  userId: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  hasUnread: boolean;
  lastMessage: {
    id: number;
    content: string;
    createdAt: string;
  };
}

export default function ForwardMessageModal({ 
  message, 
  isOpen, 
  onClose 
}: ForwardMessageModalProps) {
  const [selectedTab, setSelectedTab] = useState<'rooms' | 'direct'>('rooms');
  const [searchQuery, setSearchQuery] = useState('');
  const { toast } = useToast();
  const { sendMessage } = useSocket();
  const [, navigate] = useLocation();
  
  // Fetch rooms the user is a member of
  const { data: rooms = [] } = useQuery<Room[]>({
    queryKey: ['/api/rooms'],
    enabled: isOpen && selectedTab === 'rooms',
  });
  
  // Fetch direct message conversations
  const { data: conversations = [] } = useQuery<DirectConversation[]>({
    queryKey: ['/api/direct-messages/conversations'],
    enabled: isOpen && selectedTab === 'direct',
  });
  
  // Filter rooms based on search query
  const filteredRooms = rooms.filter(room => 
    room.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    room.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  // Filter conversations based on search query
  const filteredConversations = conversations.filter(conv =>
    conv.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.displayName.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  // Handle forwarding to a room
  const handleForwardToRoom = async (roomId: number) => {
    if (!message) return;
    
    try {
      // Forward message content to the selected room
      await apiRequest('POST', `/api/rooms/${roomId}/messages`, {
        content: message.content,
        attachmentId: message.attachmentId || null,
        isForwarded: true,
      });
      
      toast({
        title: "Message forwarded",
        description: "Your message has been forwarded successfully",
      });
      
      onClose();
    } catch (error) {
      console.error("Error forwarding message:", error);
      toast({
        title: "Error",
        description: "Failed to forward message",
        variant: "destructive",
      });
    }
  };
  
  // Handle forwarding to a direct message conversation
  const handleForwardToDM = async (userId: number) => {
    if (!message) return;
    
    try {
      // Send a direct message to the selected user
      const res = await apiRequest('POST', `/api/direct-messages/${userId}`, {
        content: message.content,
        attachmentId: message.attachmentId || null,
        isForwarded: true,
      });
      
      toast({
        title: "Message forwarded",
        description: "Your message has been forwarded successfully",
      });
      
      // Navigate to the DM conversation if needed
      // navigate(`/dm/${userId}`);
      
      onClose();
    } catch (error) {
      console.error("Error forwarding direct message:", error);
      toast({
        title: "Error",
        description: "Failed to forward message",
        variant: "destructive",
      });
    }
  };
  
  // Reset search query when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
    }
  }, [isOpen]);
  
  if (!message) return null;
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Forward Message</DialogTitle>
          <DialogDescription>
            Choose a destination to forward this message
          </DialogDescription>
        </DialogHeader>
        
        <div className="mt-4 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <Tabs defaultValue="rooms" onValueChange={(value) => setSelectedTab(value as 'rooms' | 'direct')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="rooms" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <span>Rooms</span>
              </TabsTrigger>
              <TabsTrigger value="direct" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                <span>Direct Messages</span>
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="rooms" className="mt-2 max-h-[300px] overflow-y-auto">
              {filteredRooms.length === 0 ? (
                <div className="text-center py-4 text-gray-500">
                  {searchQuery ? "No rooms found" : "You're not a member of any rooms"}
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredRooms.map(room => (
                    <div 
                      key={room.id} 
                      className="flex items-center justify-between p-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md cursor-pointer"
                      onClick={() => handleForwardToRoom(room.id)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-md bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-500">
                          {room.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium">{room.name}</p>
                          <p className="text-xs text-gray-500 truncate max-w-[180px]">
                            {room.description || "No description"}
                          </p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        Forward
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="direct" className="mt-2 max-h-[300px] overflow-y-auto">
              {filteredConversations.length === 0 ? (
                <div className="text-center py-4 text-gray-500">
                  {searchQuery ? "No conversations found" : "You have no direct message conversations"}
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredConversations.map(conv => (
                    <div 
                      key={conv.userId} 
                      className="flex items-center justify-between p-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md cursor-pointer"
                      onClick={() => handleForwardToDM(conv.userId)}
                    >
                      <div className="flex items-center gap-3">
                        <UserAvatar username={conv.displayName} avatarUrl={conv.avatarUrl} size="small" />
                        <div>
                          <p className="font-medium">{conv.displayName}</p>
                          <p className="text-xs text-gray-500">@{conv.username}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        Forward
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
          
          <div className="border rounded-md p-3 bg-gray-50 dark:bg-gray-800/50">
            <p className="text-sm font-medium">Message preview:</p>
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 break-words line-clamp-2">
              {message.content}
            </p>
            {message.attachment && (
              <p className="text-xs text-gray-500 mt-1">
                {message.attachment.fileName ? `Attachment: ${message.attachment.fileName}` : 'Has attachment'}
              </p>
            )}
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}