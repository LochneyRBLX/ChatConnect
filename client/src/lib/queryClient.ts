import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    console.error(`API Error: ${res.status} - ${text}`);
    
    // For 401 unauthorized errors, you may want to clear stored user data
    if (res.status === 401) {
      console.warn('Authentication error detected');
    }
    
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const isFormData = data instanceof FormData;
  
  const res = await fetch(url, {
    method,
    headers: data && !isFormData ? { "Content-Type": "application/json" } : {},
    body: data 
      ? isFormData 
        ? data 
        : JSON.stringify(data) 
      : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    try {
      const endpoint = queryKey[0] as string;
      const params = queryKey.slice(1);
      const url = params.length > 0 ? `${endpoint}/${params.join('/')}` : endpoint;
      
      console.log(`Fetching data from: ${url}`);
      
      const res = await fetch(url, {
        credentials: "include",
      });

      if (res.status === 401) {
        console.log(`Authentication error when fetching: ${url}`);
        if (unauthorizedBehavior === "returnNull") {
          return null;
        }
      }

      await throwIfResNotOk(res);
      
      const data = await res.json();
      console.log(`Successfully fetched data from ${url}`, data);
      return data;
    } catch (error) {
      console.error('Query fetch error:', error);
      throw error;
    }
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});

// Make queryClient available in window for global access
declare global {
  interface Window {
    queryClient: typeof queryClient;
  }
}

window.queryClient = queryClient;
