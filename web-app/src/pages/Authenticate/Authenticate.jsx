import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Spinner from "../../components/common/Spinner/Spinner";
import { POST_LOGIN_REDIRECT_KEY } from "../../components/productDetail/ProductPreOrderForm/ProductPreOrderForm";
import useNotification from "../../hooks/useNotification";
import { useAppDispatch } from "../../redux/hooks";
import { loginWithGoogle } from "../../redux/slices/authSlice";
import { fetchCart } from "../../redux/slices/cartSlice";
import "./Authenticate.css";

export default function Authenticate() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showError } = useNotification();

  useEffect(() => {
    const authCode = new URLSearchParams(window.location.search).get("code");

    if (!authCode) {
      navigate("/login", { replace: true });
      return;
    }

    dispatch(loginWithGoogle(authCode))
      .unwrap()
      .then(() => {
        dispatch(fetchCart());
        let savedUrl = null;
        try {
          savedUrl = sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY);
          if (savedUrl) sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
        } catch {
          // Ignore
        }
        navigate(savedUrl || "/", { replace: true });
      })
      .catch((error) => {
        showError(error.message);
        navigate("/login", { replace: true });
      });
    // Only run once on mount, when the OAuth redirect lands on this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="authenticate-page">
      <Spinner />
      <p>Đang xác thực tài khoản Google...</p>
    </div>
  );
}
