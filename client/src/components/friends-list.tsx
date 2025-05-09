import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Friend, FriendWithUser, FRIEND_STATUS, User } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Link } from "wouter";
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { UserStatus } from './user-status';

interface FriendsListProps {
  currentUser: Omit<User, "password">;
}

export default function FriendsList({ currentUser }: FriendsListProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [userSearch, setUserSearch] = useState('');
  
  // Fetch friends data
  const { data: friends = [], isLoading, error } = useQuery({
    queryKey: ['/api/friends'],
    queryFn: async () => {
      const res = await fetch('/api/friends');
      if (!res.ok) throw new Error('Failed to fetch friends');
      return res.json();
    }
  });
  
  // Search users mutation
  const { data: searchResults = [], isLoading: isSearching } = useQuery({
    queryKey: ['/api/users/search', userSearch],
    queryFn: async () => {
      if (!userSearch || userSearch.length < 2) return [];
      const res = await fetch(`/api/users/search?query=${encodeURIComponent(userSearch)}`);
      if (!res.ok) throw new Error('Failed to search users');
      return res.json();
    },
    enabled: userSearch.length >= 2
  });
  
  // Create friend request mutation
  const sendRequestMutation = useMutation({
    mutationFn: async (friendId: number) => {
      const res = await apiRequest('POST', '/api/friends/request', { friendId });
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Friend request sent",
        description: "Your friend request has been sent successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/friends'] });
      setUserSearch('');
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to send friend request",
        description: error.message,
        variant: "destructive"
      });
    }
  });
  
  // Accept friend request mutation
  const acceptRequestMutation = useMutation({
    mutationFn: async (friendId: number) => {
      const res = await apiRequest('POST', '/api/friends/accept', { friendId });
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Friend request accepted",
        description: "You are now friends with this user."
      });
      queryClient.invalidateQueries({ queryKey: ['/api/friends'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to accept friend request",
        description: error.message,
        variant: "destructive"
      });
    }
  });
  
  // Decline friend request mutation
  const declineRequestMutation = useMutation({
    mutationFn: async (friendId: number) => {
      const res = await apiRequest('POST', '/api/friends/decline', { friendId });
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Friend request declined"
      });
      queryClient.invalidateQueries({ queryKey: ['/api/friends'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to decline friend request",
        description: error.message,
        variant: "destructive"
      });
    }
  });
  
  // Remove friend mutation
  const removeFriendMutation = useMutation({
    mutationFn: async (friendId: number) => {
      const res = await apiRequest('DELETE', `/api/friends/${friendId}`);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Friend removed",
        description: "This user has been removed from your friends list."
      });
      queryClient.invalidateQueries({ queryKey: ['/api/friends'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to remove friend",
        description: error.message,
        variant: "destructive"
      });
    }
  });
  
  // Filter friends by status
  const pendingRequests = friends.filter((friend: FriendWithUser) => 
    friend.status === FRIEND_STATUS.PENDING && friend.friendId === currentUser.id
  );
  
  const acceptedFriends = friends.filter((friend: FriendWithUser) => 
    friend.status === FRIEND_STATUS.ACCEPTED
  );

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 mb-2">
        <h2 className="text-2xl font-bold mb-4">Friends</h2>
        <div className="relative mb-4">
          <input
            type="text"
            placeholder="Search for users..."
            className="w-full rounded-md px-3 py-2 border border-input bg-background"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
          />
          {userSearch.length >= 2 && (
            <div className="absolute z-10 mt-1 w-full bg-background rounded-md shadow-lg border border-border">
              {isSearching ? (
                <div className="p-2 text-center">Searching...</div>
              ) : searchResults.length > 0 ? (
                <div className="max-h-60 overflow-y-auto">
                  {searchResults.map((user: User) => (
                    <div key={user.id} className="p-2 hover:bg-muted flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={user.avatarUrl || undefined} />
                          <AvatarFallback>{user.displayName.substring(0, 2)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium">{user.displayName}</div>
                          <div className="text-xs text-muted-foreground">@{user.username}</div>
                        </div>
                      </div>
                      <Button 
                        size="sm" 
                        onClick={() => sendRequestMutation.mutate(user.id)}
                        disabled={sendRequestMutation.isPending}
                      >
                        Add Friend
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-2 text-center">No users found</div>
              )}
            </div>
          )}
        </div>
      </div>
      
      <Tabs defaultValue="all" className="flex-1 flex flex-col">
        <div className="border-b px-4">
          <TabsList>
            <TabsTrigger value="all">
              All Friends
              <Badge variant="secondary" className="ml-2">{acceptedFriends.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="pending">
              Pending
              <Badge variant="secondary" className="ml-2">{pendingRequests.length}</Badge>
            </TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="all" className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <div className="flex justify-center items-center h-full">
              <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : acceptedFriends.length > 0 ? (
            <div className="space-y-2">
              {acceptedFriends.map((friend: FriendWithUser) => (
                <div key={friend.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={friend.friend.avatarUrl || undefined} />
                      <AvatarFallback>{friend.friend.displayName.substring(0, 2)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-medium">{friend.friend.displayName}</div>
                      <div className="text-sm text-muted-foreground flex items-center gap-1">
                        <UserStatus status={friend.friend.status} />
                        <span>{friend.friend.statusMessage || ''}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/dm/${friend.friend.id}`}>
                      <Button variant="ghost" size="sm">Message</Button>
                    </Link>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => removeFriendMutation.mutate(friend.friend.id)}
                      disabled={removeFriendMutation.isPending}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
              <div className="text-lg mb-2">No friends yet</div>
              <div className="text-sm">Search for users to add them as friends</div>
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="pending" className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <div className="flex justify-center items-center h-full">
              <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : pendingRequests.length > 0 ? (
            <div className="space-y-2">
              {pendingRequests.map((request: FriendWithUser) => (
                <div key={request.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={request.friend.avatarUrl || undefined} />
                      <AvatarFallback>{request.friend.displayName.substring(0, 2)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-medium">{request.friend.displayName}</div>
                      <div className="text-sm text-muted-foreground">@{request.friend.username}</div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="default" 
                      size="sm"
                      onClick={() => acceptRequestMutation.mutate(request.friend.id)}
                      disabled={acceptRequestMutation.isPending}
                    >
                      Accept
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => declineRequestMutation.mutate(request.friend.id)}
                      disabled={declineRequestMutation.isPending}
                    >
                      Decline
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
              <div className="text-lg">No pending friend requests</div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}