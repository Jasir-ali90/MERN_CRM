import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import { fetchContact, saveContact, setContactArchived } from "../store/contactsSlice";
import { fetchTimeline } from "../store/activitiesSlice";
import { showToast } from "../store/toastSlice";
import { PageHeader, Modal, Field, Spinner, ErrorState } from "../components/ui";

export default function ContactDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { current: contact, error } = useSelector((s) => s.contacts);
  const { timeline } = useSelector((s) => s.activities);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState(null);

  useEffect(() => {
    dispatch(fetchContact(id));
    dispatch(fetchTimeline({ relatedModel: "Contact", relatedId: id }));
  }, [dispatch, id]);

  useEffect(() => {
    if (contact) {
      setForm({
        name: contact.name, email: contact.email, phone: contact.phone || "",
        jobTitle: contact.jobTitle || "", address: contact.address || "", notes: contact.notes || "",
      });
    }
  }, [contact]);

  if (error) return <ErrorState message={error} onRetry={() => dispatch(fetchContact(id))} />;
  if (!contact || !form) return <Spinner />;

  const save = async (e) => {
    e.preventDefault();
    const result = await dispatch(saveContact({ id, ...form }));
    if (result.error) dispatch(showToast(result.payload, "error"));
    else {
      dispatch(showToast("Contact updated"));
      setEditOpen(false);
    }
  };

  return (
    <>
      <PageHeader
        title={contact.name}
        subtitle={contact.jobTitle ? `${contact.jobTitle}${contact.company ? " at " + contact.company.name : ""}` : undefined}
        actions={
          <>
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
            <button className="btn" onClick={() => setEditOpen(true)}>Edit</button>
            <button
              className={contact.isArchived ? "btn btn-success" : "btn btn-danger"}
              onClick={async () => {
                await dispatch(setContactArchived({ id, archived: !contact.isArchived }));
                dispatch(showToast(contact.isArchived ? "Contact restored" : "Contact archived"));
              }}
            >
              {contact.isArchived ? "Restore" : "Archive"}
            </button>
          </>
        }
      />

      <div className="detail-grid">
        <div className="card">
          <h3 className="card-title">Details</h3>
          <div className="info-row"><span className="info-label">Email</span><span className="info-value">{contact.email}</span></div>
          <div className="info-row"><span className="info-label">Phone</span><span className="info-value">{contact.phone || "-"}</span></div>
          <div className="info-row"><span className="info-label">Address</span><span className="info-value">{contact.address || "-"}</span></div>
          <div className="info-row"><span className="info-label">Company</span><span className="info-value">{contact.company?.name || "-"}</span></div>
          <div className="info-row"><span className="info-label">Notes</span><span className="info-value">{contact.notes || "-"}</span></div>
        </div>

        <div className="card">
          <h3 className="card-title">Activity Timeline</h3>
          {timeline.length === 0 ? (
            <p className="cell-muted">No activities recorded yet</p>
          ) : (
            <div className="timeline">
              {timeline.slice(0, 10).map((a) => (
                <div key={a._id} className="timeline-item">
                  <div className="timeline-dot">{a.type[0]}</div>
                  <div className="timeline-content">
                    <h4>{a.subject}</h4>
                    <div className="timeline-meta">
                      {a.type} · {a.owner?.name} · {new Date(a.createdAt).toLocaleString()}
                    </div>
                    {a.description && <p style={{ marginTop: 4 }}>{a.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {editOpen && (
        <Modal title="Edit Contact" onClose={() => setEditOpen(false)}>
          <form onSubmit={save}>
            <div className="form-grid">
              <Field label="Name *"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
              <Field label="Email *"><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
              <Field label="Phone"><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
              <Field label="Job Title"><input value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} /></Field>
            </div>
            <Field label="Address"><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
            <Field label="Notes"><textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
            <button className="btn">Save Changes</button>
          </form>
        </Modal>
      )}
    </>
  );
}
