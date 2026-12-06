import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "~/Gadgets/Aecg_Store";
import { selectAuthToken } from "~/Store/Auth/Aecu_AuthSelector";

// Chưa đăng nhập -> chỉ được vào /auth
export function Aecg_RequireAuth() {
  const strToken = useAppSelector(selectAuthToken);

  const objLocation = useLocation();
  if (!strToken) {
    return (
      <Navigate to="/auth" replace state={{ strFrom: objLocation.pathname }} />
    );
  }
  return <Outlet />;
}

// Đã đăng nhập rồi thì không cho vào lại /auth
export function Aecg_PublicOnly() {
  const strToken = useAppSelector(selectAuthToken);
  return strToken ? <Navigate to="/" replace /> : <Outlet />;
}
