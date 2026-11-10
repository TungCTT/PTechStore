import { OAuthConfig } from "../constants/oauthConstants";

export const redirectToGoogleLogin = () => {
  const params = new URLSearchParams({
    redirect_uri: OAuthConfig.redirectUri,
    response_type: "code",
    client_id: OAuthConfig.clientId,
    scope: "openid email profile",
  });

  window.location.href = `${OAuthConfig.authUri}?${params.toString()}`;
};
