import AppRouter from "./routes/AppRouter";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useToast } from "./Toast/ToastProvider";
import {
  hideEndRefreshTokenFn,
  setCredentials,
  logout,
} from "./features/auth/authSlice";
import {
  getShowEndRefreshToken,
  getUserDetails,
} from "./features/auth/authSelectors";
import localStorageServices from "./services/localStorageServices";
import SessionExpiredDialog from "./features/auth/components/SessionExpiredDialog";
import {
  useGetNotificationsQuery,
  useLogoutApiMutation,
} from "./features/auth/authApi";
import {
  addNotification,
  setNotifications,
} from "./services/notifications/notificationSlice";
import socket from "./services/notifications/socket";
export default function App() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();

  const showEndRefreshToken = useSelector(getShowEndRefreshToken);
  const user = useSelector(getUserDetails);

  const [logoutApi] = useLogoutApiMutation();
  const [initialized, setInitialized] = useState(false);
  // Fetch notifications from DB
  const { data: notifications, refetch } = useGetNotificationsQuery(
    user?.userid,
    {
      skip: !user?.userid,
    },
  );

  const Fulllogout = async () => {
    try {
      await logoutApi().unwrap();
    } catch (err) {
      console.error(err);
    }
  };

  // Initialize auth
  useEffect(() => {
    const token = localStorageServices.getToken();

    if (token) {
      dispatch(setCredentials(token));
    } else {
      Fulllogout();
      dispatch(logout());
    }

    setInitialized(true);
  }, [dispatch]);

  // Set notifications after DB fetch
  useEffect(() => {
    if (notifications) {
      console.log("notifications database", notifications);

      dispatch(setNotifications(notifications));
    }
  }, [notifications, dispatch]);

  // Socket connection
  useEffect(() => {
    if (!user?.userid) return;

    const token = localStorageServices.getToken();
    if (!token) return;

    if (!socket.connected) {
      socket.connect();
    }

    const registerUser = () => {
      console.log("✅ Registering user:", user.userid);
      socket.emit("registerUser", user.userid);
    };

    // If already connected
    if (socket.connected) {
      registerUser();
    }

    socket.on("connect", () => {
      console.log("✅ Socket connected:", socket.id);
      registerUser();
    });

    socket.on("connect_error", (err) => {
      console.log("❌ Socket error:", err.message);
    });

    socket.on("sendNotificationsToAdmin", (notification) => {
      console.log("📢 Notification received:", notification);
      toast.success(
        `${notification.title}`,
        `${notification.message}`,
        5000,
        () => navigate("/dashboard/notifications"),
      );

      dispatch(addNotification(notification));
      refetch();
    });

    return () => {
      socket.off("connect");
      socket.off("connect_error");
      socket.off("sendNotificationsToAdmin");
    };
  }, [user?.userid, dispatch, refetch]);
  const handleLoginRedirect = () => {
    dispatch(logout());
    dispatch(hideEndRefreshTokenFn());
    navigate("/login");
  };

  if (!initialized) return null;

  return (
    <>
      <SessionExpiredDialog
        open={showEndRefreshToken}
        onLogin={handleLoginRedirect}
      />

      <AppRouter />
    </>
  );
}
