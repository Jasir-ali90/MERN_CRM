import { Link } from "react-router-dom";
import { EmptyState } from "../components/ui";

export default function NotFound() {
  return (
    <div className="login-page">
      <div className="login-card" style={{ textAlign: "center" }}>
        <h1>404</h1>
        <p className="login-sub">Page not found</p>
        <EmptyState title="This page doesn't exist" />
        <Link className="btn" to="/">Back to Dashboard</Link>
      </div>
    </div>
  );
}
