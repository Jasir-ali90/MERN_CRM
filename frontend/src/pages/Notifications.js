import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  fetchNotifications, markNotificationRead, markAllNotificationsRead,
} from "../store/notificationsSlice";
import { PageHeader, Spinner, EmptyState } from "../components/ui";

export default function Notifications() {
  const dispatch = useDispatch();
  const { items, unreadCount, loading } = useSelector((s) => s.notifications);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle={`${unreadCount} unread`}
        actions={
          unreadCount > 0 && (
            <button className="btn btn-secondary" onClick={() => dispatch(markAllNotificationsRead())}>
              Mark all as read
            </button>
          )
        }
      />

      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState title="No notifications" hint="You're all caught up" />
      ) : (
        <div className="card" style={{ padding: 0 }}>
          {items.map((n) => (
            <div key={n._id} className={`notif-item ${n.isRead ? "" : "unread"}`}>
              <span className={`notif-dot ${n.isRead ? "read" : ""}`} />
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 13.5 }}>{n.message}</p>
                <span className="cell-muted">{new Date(n.createdAt).toLocaleString()}</span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {n.link && (
                  <Link className="btn btn-sm btn-secondary" to={n.link}>View</Link>
                )}
                {!n.isRead && (
                  <button className="btn btn-sm btn-secondary" onClick={() => dispatch(markNotificationRead(n._id))}>
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
