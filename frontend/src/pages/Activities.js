import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchFollowUps, fetchActivities, createActivity, completeActivity } from "../store/activitiesSlice";
import { showToast } from "../store/toastSlice";
import { PageHeader, Modal, Field, Spinner, EmptyState, Pagination, Badge } from "../components/ui";

const TABS = [
  { key: "overdue", label: "Overdue" },
  { key: "dueToday", label: "Due Today" },
  { key: "upcoming", label: "Upcoming" },
  { key: "all", label: "All Activities" },
];

export default function Activities() {
  const dispatch = useDispatch();
  const { followUps, items, total, page, pages, loading } = useSelector((s) => s.activities);
  const { user } = useSelector((s) => s.auth);
  const [tab, setTab] = useState("overdue");
  const [logOpen, setLogOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [listPage, setListPage] = useState(1);

  useEffect(() => {
    dispatch(fetchFollowUps());
  }, [dispatch]);

  useEffect(() => {
    if (tab === "all") dispatch(fetchActivities({ page: listPage, limit: 10 }));
  }, [dispatch, tab, listPage]);

  const complete = async (id) => {
    await dispatch(completeActivity({ id }));
    dispatch(showToast("Follow-up completed"));
    dispatch(fetchFollowUps());
    if (tab === "all") dispatch(fetchActivities({ page: listPage, limit: 10 }));
  };

  const addActivity = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    setBusy(true);
    const result = await dispatch(createActivity({
      type: fd.get("type"),
      subject: fd.get("subject"),
      description: fd.get("description") || undefined,
      dateTime: fd.get("dateTime") || new Date().toISOString(),
      dueDate: fd.get("dueDate") || undefined,
      reminder: !!fd.get("reminder"),
      owner: user.id,
    }));
    setBusy(false);
    if (result.error) dispatch(showToast(result.payload, "error"));
    else {
      dispatch(showToast("Activity created"));
      setLogOpen(false);
      dispatch(fetchFollowUps());
      if (tab === "all") dispatch(fetchActivities({ page: listPage, limit: 10 }));
    }
  };

  const renderRow = (a) => (
    <div key={a._id} className="notif-item">
      <div>
        <strong style={{ fontSize: 13.5 }}>{a.subject}</strong>
        <div className="cell-muted">
          {a.type} · {a.owner?.name || "You"} ·{" "}
          {a.dueDate ? `Due ${new Date(a.dueDate).toLocaleDateString()}` : new Date(a.dateTime).toLocaleDateString()}
        </div>
      </div>
      <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
        {a.isCompleted ? (
          <Badge value="Completed" />
        ) : a.dueDate ? (
          <button className="btn btn-sm btn-success" onClick={() => complete(a._id)}>Complete</button>
        ) : null}
      </div>
    </div>
  );

  const list =
    tab === "all" ? items : (followUps[tab] || []);

  return (
    <>
      <PageHeader
        title="Follow-ups & Activities"
        actions={<button className="btn" onClick={() => setLogOpen(true)}>+ Log Activity</button>}
      />

      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`tab ${tab === t.key ? "active" : ""}`}
            onClick={() => { setTab(t.key); setListPage(1); }}
          >
            {t.label}
            {t.key !== "all" && followUps[t.key] ? ` (${followUps[t.key].length})` : ""}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : list.length === 0 ? (
        <EmptyState
          title={tab === "overdue" ? "No overdue follow-ups 🎉" : "Nothing here"}
          hint={tab === "all" ? "Log an activity to get started" : undefined}
        />
      ) : (
        <div className="card" style={{ padding: 0 }}>
          {tab === "all"
            ? list.map(renderRow)
            : list.map(renderRow)}
        </div>
      )}

      {tab === "all" && (
        <Pagination page={page} pages={pages} total={total} onPage={setListPage} />
      )}

      {logOpen && (
        <Modal title="Log Activity" onClose={() => setLogOpen(false)}>
          <form onSubmit={addActivity}>
            <Field label="Type *">
              <select name="type" required>
                {["Call", "Meeting", "Email", "Note", "Task"].map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Subject *"><input name="subject" required /></Field>
            <Field label="Description"><textarea name="description" rows={2} /></Field>
            <Field label="Date & Time"><input name="dateTime" type="datetime-local" /></Field>
            <Field label="Follow-up Due Date"><input name="dueDate" type="date" /></Field>
            <label style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12, fontSize: 13 }}>
              <input type="checkbox" name="reminder" /> Set reminder
            </label>
            <button className="btn" disabled={busy}>Save</button>
          </form>
        </Modal>
      )}
    </>
  );
}
