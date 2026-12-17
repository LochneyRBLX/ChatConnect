import { Link } from "wouter";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#e7e7e7] p-4 text-[#333] dark:bg-[#17191d] dark:text-[#ddd]">
      <section className="w-full max-w-lg border border-[#b7c9d8] bg-white dark:border-[#343b44] dark:bg-[#22262d]">
        <div className="border-b border-[#b7c9d8] bg-[#dceaf5] px-4 py-2 dark:border-[#343b44] dark:bg-[#2b3b4b]">
          <h1 className="text-sm font-bold text-[#245780] dark:text-[#b9d8f2]">Page Not Found</h1>
        </div>
        <div className="p-6">
          <div className="mb-3 flex items-center gap-2"><AlertCircle className="h-6 w-6 text-[#b94a48]" /><h2 className="text-xl font-bold">404 — Nothing here</h2></div>
          <p className="text-sm text-[#666] dark:text-[#aaa]">The page you requested could not be found. It may have moved or the address may be incorrect.</p>
          <Link href="/" className="mt-5 inline-block border border-[#1b5689] bg-[#337ab7] px-4 py-2 text-sm font-bold text-white hover:bg-[#286090]">Return Home</Link>
        </div>
      </section>
    </div>
  );
}
