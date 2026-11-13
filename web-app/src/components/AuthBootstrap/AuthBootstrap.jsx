import { useEffect } from "react";
import { useAppDispatch } from "../../redux/hooks";
import { fetchCurrentUser } from "../../redux/slices/authSlice";
import { getToken } from "../../services/localStorageService";

// Restores the session on app start: if a token is stored, load the user it belongs to.
export default function AuthBootstrap() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (getToken()) {
      dispatch(fetchCurrentUser());
    }
  }, [dispatch]);

  return null;
}
