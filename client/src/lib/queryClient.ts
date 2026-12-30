import { QueryClient, type QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (res.ok) return;

  let message = res.statusText;
  try {
    const data = (await res.json()) as { error?: string };
    if (data?.error) message = data.error;
  } catch {
    // non-JSON error body
  }
  throw new Error(message || `Request failed with status ${res.status}`);
}

const getQueryFn: QueryFunction<unknown> = async ({ queryKey, signal }) => {
  const url = queryKey.join("/") as string;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal,
  });
  await throwIfResNotOk(res);
  return res.json();
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn,
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 60_000,
      retry: false,
    },
  },
});
