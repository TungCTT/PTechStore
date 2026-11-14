import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "../redux/hooks";
import { loginWithPassword, logoutUser as logoutThunk } from "../redux/slices/authSlice";
import { getToken } from "../services/localStorageService";

export default function useAuth() {
  const dispatch = useAppDispatch();
  const { user, initializing, loading } = useAppSelector((state) => state.auth);

  const loginUser = useCallback(
    async (credentials) => {
      return await dispatch(loginWithPassword(credentials)).unwrap();
    },
    [dispatch]
  );

  const logoutUser = useCallback(async () => {
    await dispatch(logoutThunk());
  }, [dispatch]);

  return {
    user,
    initializing,
    isInitializing: initializing,
    loading,
    isAuthenticated: Boolean(user || getToken()),
    loginUser,
    logoutUser,
  };
}
