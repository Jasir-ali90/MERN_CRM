import { useDispatch, useSelector } from "react-redux";
import { dismissToast } from "../store/toastSlice";
import { useEffect } from "react";

function Toast({ toast, onDismiss }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 4000);
    return () => clearTimeout(t);
  }, [onDismiss]);

  return (
    <div className={`toast toast-${toast.type}`} onClick={onDismiss}>
      {toast.message}
    </div>
  );
}

export default function Toasts() {
  const dispatch = useDispatch();
  const { toasts } = useSelector((s) => s.toast);

  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} onDismiss={() => dispatch(dismissToast(t.id))} />
      ))}
    </div>
  );
}
