
import axiosInstance from "@/utils/axiosInstance";
import { useQuery } from "@tanstack/react-query";

const fetchAdmin = async () => {
  const response = await axiosInstance.get("/logged-in-admin");

  if (!response.data?.success || !response.data?.user) {
    throw new Error("Admin authentication failed");
  }

  return response.data.user;
};

export const useAdmin = () => {
  const {
    data: admin,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["admin"],
    queryFn: fetchAdmin,
    staleTime: 1000 * 60 * 5,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    admin,
    isLoading,
    isError,
    isFetching,
    refetch,
  };
};
