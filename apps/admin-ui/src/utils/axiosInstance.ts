
import axios, {
  AxiosError,
  InternalAxiosRequestConfig,
} from "axios";

const GATEWAY_URL = (
  process.env.NEXT_PUBLIC_API_GATEWAY_URL || "http://localhost:8080"
).replace(/\/+$/, "");

const BASE_URL = `${GATEWAY_URL}/api`;

type RetryableRequest = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

type RefreshSubscriber = {
  resolve: () => void;
  reject: (error: unknown) => void;
};

let isRefreshing = false;
let refreshSubscribers: RefreshSubscriber[] = [];

const handleLogout = () => {
  if (typeof window === "undefined") return;

  const pathname = window.location.pathname;

  if (
    pathname === "/login" ||
    pathname === "/"
  ) {
    return;
  }

  window.location.href = "/";
};

const subscribeTokenRefresh = (
  resolve: () => void,
  reject: (error: unknown) => void
) => {
  refreshSubscribers.push({ resolve, reject });
};

const onRefreshSuccess = () => {
  refreshSubscribers.forEach((subscriber) => {
    subscriber.resolve();
  });

  refreshSubscribers = [];
};

const onRefreshFailure = (error: unknown) => {
  refreshSubscribers.forEach((subscriber) => {
    subscriber.reject(error);
  });

  refreshSubscribers = [];
};

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | RetryableRequest
      | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry
    ) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url ?? "";

    const excludedEndpoints = [
      "/refresh-token",
      "/login",
    ];

    if (
      excludedEndpoints.some((endpoint) =>
        requestUrl.includes(endpoint)
      )
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        subscribeTokenRefresh(
          () => resolve(axiosInstance(originalRequest)),
          reject
        );
      });
    }

    isRefreshing = true;

    try {
      await axios.post(
        `${BASE_URL}/refresh-token`,
        {},
        {
          withCredentials: true,
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      isRefreshing = false;

      onRefreshSuccess();

      return axiosInstance(originalRequest);
    } catch (refreshError) {
      isRefreshing = false;

      onRefreshFailure(refreshError);

      handleLogout();

      return Promise.reject(refreshError);
    }
  }
);

export default axiosInstance;
