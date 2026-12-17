import { useAuth } from "@/hooks/use-auth";
import { Redirect, Link } from "wouter";
import FriendsList from "@/components/friends-list";
import { Loader2 } from "lucide-react";

export default function FriendsPage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-[#e7e7e7] dark:bg-[#17191d]"><Loader2 className="h-7 w-7 animate-spin text-[#286090]" /></div>;
  }

  if (!user) return <Redirect to="/auth" />;

  return (
    <div className="min-h-screen bg-[#e7e7e7] text-[#333] dark:bg-[#17191d] dark:text-[#ddd]">
      <header className="sticky top-0 z-20 flex h-11 items-center justify-between border-b border-[#174f82] bg-[#286090] px-5 text-white shadow-sm">
        <div className="flex items-center gap-5">
          <Link href="/" className="text-lg font-black tracking-tight">CHATCONNECT</Link>
          <nav className="flex items-center gap-4 text-xs font-bold">
            <Link href="/" className="opacity-80 hover:opacity-100">HOME</Link>
            <Link href="/friends" className="border-b-2 border-white py-3">FRIENDS</Link>
            <Link href="/profile" className="opacity-80 hover:opacity-100">PROFILE</Link>
          </nav>
        </div>
        <span className="text-xs">Friends & Connections</span>
      </header>
      <main className="mx-auto max-w-[1180px] p-4 md:p-6">
        <section className="overflow-hidden border border-[#b7c9d8] bg-white dark:border-[#343b44] dark:bg-[#22262d]">
          <div className="border-b border-[#b7c9d8] bg-[#dceaf5] px-4 py-2 dark:border-[#343b44] dark:bg-[#2b3b4b]">
            <h1 className="text-base font-bold text-[#245780] dark:text-[#b9d8f2]">Friends</h1>
          </div>
          <div className="p-3"><FriendsList currentUser={user} /></div>
        </section>
      </main>
    </div>
  );
}
