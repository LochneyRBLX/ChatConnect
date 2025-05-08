import { useAuth } from '@/hooks/use-auth';
import { Redirect } from 'wouter';
import FriendsList from '@/components/friends-list';
import { Loader2 } from 'lucide-react';

export default function FriendsPage() {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }
  
  if (!user) {
    return <Redirect to="/auth" />;
  }
  
  return (
    <div className="container mx-auto h-screen py-6">
      <div className="grid grid-cols-1 h-full border rounded-lg overflow-hidden">
        <FriendsList currentUser={user} />
      </div>
    </div>
  );
}