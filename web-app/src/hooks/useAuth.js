import { useAppSelector } from "../redux/hooks";

export default function useAuth() {
  const { user, initializing, loading } = useAppSelector((state) => state.auth);

  return {
    user,
    initializing,
    loading,
    isAuthenticated: Boolean(user),
  };
}
