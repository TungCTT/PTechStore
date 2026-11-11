import { useEffect } from "react";
import { useAppDispatch } from "../../redux/hooks";
import { initializeAuth } from "../../redux/slices/authSlice";
import { fetchAllAdminData } from "../../redux/slices/adminDataSlice";
import { getAccessToken } from "../../services/localStorageService";

function AuthBootstrap({ children }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(initializeAuth());
    if (getAccessToken()) {
      dispatch(fetchAllAdminData());
    }
  }, [dispatch]);

  return children;
}

export default AuthBootstrap;
