import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import { fetchLead, saveLead, assignLead, convertLead } from "../store/leadsSlice";
import { fetchTimeline, createActivity, completeActivity } from "../store/activitiesSlice";
import { fetchUsers } from "../store/usersSlice";
import { showToast } from "../store/toastSlice";
import api from "../api/axios";
import { PageHeader, Modal, Field, Badge, Spinner, ErrorState } from "../components/ui";

export default function LeadDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { current: lead, error } = useSelector((s) => s.leads);
  const { timeline, followUps } = useSelector((s) => s.activities);
  const { user } = useSelector((s) => s.auth);
  const { items: users } = useSelector((s) => s.users);

  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignTo, setAssignTo] = useState("");
  const [activityOpen, setActivityOpen] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [busy, setBusy] = useState(false);

  const canAssign = user?.role === "Admin" || user?.role === "Sales Manager";
  const isOwner = lead && (lead.assignedTo?._id === user?.id);

  useEffect(() => {
    dispatch(fetchLead(id));
    dispatch(fetchTimeline({ relatedModel: "Lead", relatedId: id }));
    if (canAssign) dispatch(fetchUsers({ limit: 100 }));
    api
      .get("/attachments", { params: { relatedModel: "Lead", relatedId: id } })
      .then(({ data }) => setAttachments(data.attachments))
      .catch(() => {});
  }, [dispatch, id, canAssign]);

  useEffect(() => {
    if (lead) {
      setForm({
        name: lead.name, company: lead.company || "", email: lead.email || "",
        phone: lead.phone || "", source: lead.source, interest: lead.interest || "",
        estimatedValue: lead.estimatedValue, priority: lead.priority,
        notes: lead.notes || "", status: lead.status,
      });
    }
  }, [lead]);

  if (error) return <ErrorState message={error} onRetry={() => dispatch(fetchLead(id))} />;
  if (!lead || !form) return <Spinner />;

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const result = await dispatch(saveLead({ id, ...form }));
    setBusy(false);
    if (result.error) dispatch(showToast(result.payload, "error"));
    else { dispatch(showToast("Lead updated")); setEditOpen(false); }
  };

  const doAssign = async (e) => {
    e.preventDefault();
    setBusy(true);
    const result = await dispatch(assignLead({ id, assignedTo: assignTo }));
    setBusy(false);
    if (result.error) dispatch(showToast(result.payload, "error"));
    else {
      dispatch(showToast("Lead reassigned"));
      setAssignOpen(false);
      dispatch(fetchTimeline({ relatedModel: "Lead", relatedId: id }));
    }
  };

  const doConvert = async () => {
    if (!window.confirm("Convert this lead into a contact, company and deal?")) return;
    setBusy(true);
    const result = await dispatch(convertLead(id));
    setBusy(false);
    if (result.error) dispatch(showToast(result.payload, "error"));
    else {
      dispatch(showToast("Lead converted into contact + deal"));
      navigate("/pipeline");
    }
  };

  const addActivity = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      type: fd.get("type"), subject: fd.get("subject"),
      description: fd.get("description") || undefined,
      dateTime: fd.get("dateTime") || new Date().toISOString(),
      dueDate: fd.get("dueDate") || undefined, reminder: !!fd.get("reminder"),
      relatedModel: "Lead", relatedId: id, owner: user.id,
    };
    const result = await dispatch(createActivity(payload));
    if (result.error) dispatch(showToast(result.payload, "error"));
    else {
      dispatch(showToast("Activity recorded"));
      setActivityOpen(false);
      dispatch(fetchTimeline({ relatedModel: "Lead", relatedId: id }));
    }
  };

  const uploadFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("relatedModel", "Lead");
    fd.append("relatedId", id);
    try {
      await api.post("/attachments", fd);
      dispatch(showToast("File uploaded"));
      const { data } = await api.get("/attachments", { params: { relatedModel: "Lead", relatedId: id } });
      setAttachments(data.attachments);
    } catch (err) {
      dispatch(showToast(err.message, "error"));
    }
  };

  const completeFollowUp = async (activityId) => {
    await dispatch(completeActivity({ id: activityId }));
    dispatch(showToast("Follow-up completed"));
    dispatch(fetchTimeline({ relatedModel: "Lead", relatedId: id }));
  };

  return (
    <>
      <PageHeader
        title={lead.name}
        subtitle={`${lead.company || "No company"} · ${lead.source}`}
        actions={
          <>
            <button className="btn btn-secondary" onClick={() => navigate("/leads")}>Back</button>
            <button className="btn" onClick={() => setEditOpen(true)}>Edit</button>
            {canAssign && <button className="btn btn-secondary" onClick={() => setAssignOpen(true)}>Reassign</button>}
            {lead.status !== "Converted" && (
              <button className="btn btn-success" disabled={busy} onClick={doConvert}>Convert to Deal</button>
            )}
          </>
        }
      />

      <div className="detail-grid">
        <div>
          <div className="card">
            <h3 className="card-title">Lead Details</h3>
            <div className="info-row"><span className="info-label">Status</span><span className="info-value"><Badge value={lead.status} /></span></div>
            <div className="info-row"><span className="info-label">Priority</span><span className="info-value"><Badge value={lead.priority} /></span></div>
            <div className="info-row"><span className="info-label">Email</span><span className="info-value">{lead.email || "-"}</span></div>
            <div className="info-row"><span className="info-label">Phone</span><span className="info-value">{lead.phone || "-"}</span></div>
            <div className="info-row"><span className="info-label">Interest</span><span className="info-value">{lead.interest || "-"}</span></div>
            <div className="info-row"><span className="info-label">Estimated Value</span><span className="info-value">${Number(lead.estimatedValue).toLocaleString()}</span></div>
            <div className="info-row"><span className="info-label">Assigned To</span><span className="info-value">{lead.assignedTo?.name || "Unassigned"}</span></div>
            <div className="info-row"><span className="info-label">Notes</span><span className="info-value">{lead.notes || "-"}</span></div>
          </div>

          {lead.assignmentHistory?.length > 0 && (
            <div className="card">
              <h3 className="card-title">Assignment History</h3>
              {lead.assignmentHistory.map((h, i) => (
                <div key={i} className="info-row">
                  <span className="info-label">
                    {h.fromUser ? `${h.fromUser.name} → ${h.toUser?.name || "-"}` : `Created for ${h.toUser?.name || "-"}`}
                  </span>
                  <span className="cell-muted">{new Date(h.at).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          )}

          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3>Attachments</h3>
              <label className="btn btn-sm btn-secondary" style={{ cursor: "pointer" }}>
                Upload file
                <input type="file" hidden onChange={uploadFile} />
              </label>
            </div>
            {attachments.length === 0 ? (
              <p className="cell-muted">No files uploaded</p>
            ) : (
              attachments.map((a) => (
                <div key={a._id} className="attachment-row">
                  <div>
                    <strong style={{ fontSize: 13 }}>{a.originalName}</strong>
                    <div className="cell-muted">
                      {a.uploader?.name} · {(a.size / 1024).toFixed(1)} KB · {new Date(a.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <a className="btn btn-sm btn-secondary" href={`http://localhost:5000/api/attachments/${a._id}/download`} target="_blank" rel="noreferrer">
                    Download
                  </a>
                </div>
              ))
            )}
          </div>

          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3>Activity Timeline</h3>
              <button className="btn btn-sm" onClick={() => setActivityOpen(true)}>+ Log Activity</button>
            </div>
            {timeline.length === 0 ? (
              <p className="cell-muted">No activities yet</p>
            ) : (
              <div className="timeline">
                {timeline.map((a) => (
                  <div key={a._id} className="timeline-item">
                    <div className="timeline-dot">{a.type[0]}</div>
                    <div className="timeline-content">
                      <h4>{a.subject}</h4>
                      <div className="timeline-meta">
                        {a.type} · {a.owner?.name} · {new Date(a.createdAt).toLocaleString()}
                      </div>
                      {a.description && <p style={{ marginTop: 4, fontSize: 13 }}>{a.description}</p>}
                      {a.dueDate && !a.isCompleted && (
                        <button className="btn btn-sm btn-success" style={{ marginTop: 8 }} onClick={() => completeFollowUp(a._id)}>
                          Mark Follow-up Complete
                        </button>
                      )}
                      {a.isCompleted && <span className="badge badge-green" style={{ marginTop: 8 }}>Completed</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <h3 className="card-title">Follow-ups</h3>
          <p className="cell-muted" style={{ marginBottom: 8 }}>
            Overdue: <strong>{followUps?.overdue?.length || 0}</strong> · Today: <strong>{followUps?.dueToday?.length || 0}</strong>
          </p>
          {isOwner && (
            <button className="btn btn-secondary" onClick={() => setActivityOpen(true)} style={{ width: "100%" }}>
              Schedule Follow-up
            </button>
          )}
        </div>
      </div>

      {editOpen && (
        <Modal title="Edit Lead" onClose={() => setEditOpen(false)} wide>
          <form onSubmit={save}>
            <div className="form-grid">
              <Field label="Name *"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
              <Field label="Company"><input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
              <Field label="Email"><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
              <Field label="Phone"><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
              <Field label="Interest"><input value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })} /></Field>
              <Field label="Estimated Value ($)"><input type="number" min="0" value={form.estimatedValue} onChange={(e) => setForm({ ...form, estimatedValue: e.target.value })} /></Field>
              <Field label="Priority">
                <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                  {["Low", "Medium", "High", "Urgent"].map((p) => <option key={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="Status">
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  {["New", "Contacted", "Qualified", "Unqualified", "Converted"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Notes"><textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
            <button className="btn" disabled={busy}>Save Changes</button>
          </form>
        </Modal>
      )}

      {assignOpen && (
        <Modal title="Reassign Lead" onClose={() => setAssignOpen(false)}>
          <form onSubmit={doAssign}>
            <Field label="Assign to *">
              <select required value={assignTo} onChange={(e) => setAssignTo(e.target.value)}>
                <option value="">Select user...</option>
                {users.filter((u) => u.id !== lead.assignedTo?._id).map((u) => (
                  <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                ))}
              </select>
            </Field>
            <button className="btn" disabled={busy}>Reassign</button>
          </form>
        </Modal>
      )}

      {activityOpen && (
        <Modal title="Log Activity / Schedule Follow-up" onClose={() => setActivityOpen(false)}>
          <form onSubmit={addActivity}>
            <Field label="Type *">
              <select name="type" required>
                {["Call", "Meeting", "Email", "Note", "Task"].map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Subject *"><input name="subject" required placeholder="e.g. Follow-up call" /></Field>
            <Field label="Description"><textarea name="description" rows={2} /></Field>
            <Field label="Date & Time"><input name="dateTime" type="datetime-local" /></Field>
            <Field label="Follow-up Due Date"><input name="dueDate" type="date" /></Field>
            <label style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12, fontSize: 13 }}>
              <input type="checkbox" name="reminder" /> Set reminder
            </label>
            <button className="btn" disabled={busy}>Save Activity</button>
          </form>
        </Modal>
      )}
    </>
  );
}
