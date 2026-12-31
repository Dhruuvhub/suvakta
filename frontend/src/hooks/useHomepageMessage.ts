import { useClubData } from "@/components/Portal";

const defaultMessage = "9&10 October 2026 , Miranda House";

export function useHomepageMessage() {
  const { data, setData, status, loading } = useClubData<{ message: string | null }>(
    "/api/public/homepage-message",
  );
  return { message: loading ? "" : data?.message ?? defaultMessage, ready: !!data, setData, status };
}
