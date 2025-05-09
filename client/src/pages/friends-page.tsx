import { useAuth } from '@/hooks/use-auth';
import { Redirect, Link } from 'wouter';
import FriendsList from '@/components/friends-list';
import { Loader2, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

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
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Friends</h1>
        <Link href="/">
          <Button variant="ghost" size="sm" className="flex items-center gap-2">
            <Home className="h-4 w-4" />
            Home
          </Button>
        </Link>
      </div>
      <div className="grid grid-cols-1 h-[calc(100%-60px)] border rounded-lg overflow-hidden">
        <FriendsList currentUser={user} />
      </div>
    </div>
  );
}