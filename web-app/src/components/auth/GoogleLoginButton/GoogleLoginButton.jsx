import Button from "../../common/Button/Button";
import { GoogleIcon } from "../../common/Icons/Icons";
import { redirectToGoogleLogin } from "../../../utils/googleAuth";

export default function GoogleLoginButton({ children }) {
  return (
    <Button variant="google" size="lg" fullWidth onClick={redirectToGoogleLogin}>
      <GoogleIcon />
      {children}
    </Button>
  );
}
