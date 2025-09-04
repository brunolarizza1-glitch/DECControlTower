import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    try {
      const text = (await res.text()) || res.statusText;
      throw new Error(`${res.status}: ${text}`);
    } catch (textError) {
      // Fallback if we can't read response text
      throw new Error(`${res.status}: ${res.statusText || 'Network error'}`);
    }
  }
}

const getAuthHeaders = async (): Promise<Record<string, string>> => {
  // No auth headers for now - will be implemented with new auth system
  return {};
};

export async function apiRequest(
  url: string,
  options?: {
    method?: string;
    body?: string;
  }
): Promise<Response> {
  try {
    const authHeaders = await getAuthHeaders();
    
    const res = await fetch(url, {
      method: options?.method || "GET",
      headers: { 
        ...(options?.body ? { "Content-Type": "application/json" } : {}),
        ...authHeaders,
      },
      body: options?.body,
      credentials: "include",
    });

    await throwIfResNotOk(res);
    return res;
  } catch (error) {
    // Log error for debugging but don't expose internal details
    console.error('API request failed:', error);
    throw error;
  }
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    try {
      const authHeaders = await getAuthHeaders();
      
      const res = await fetch(queryKey.join("/") as string, {
        credentials: "include",
        headers: authHeaders,
      });

      if (unauthorizedBehavior === "returnNull" && res.status === 401) {
        return null;
      }

      await throwIfResNotOk(res);
      return await res.json();
    } catch (error) {
      // Log error for debugging
      console.error('Query failed:', error);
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

// Add global error handlers for unhandled rejections
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    // Prevent the default behavior that logs the error to console
    event.preventDefault();
  });
}
