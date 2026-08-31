import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchUsers, createUser, updateUser, setUserActive } from "../store/usersSlice";
import { showToast } from "../store/toastSlice";
import { PageHeader, Modal, Field, Badge, Pagination, Spinner, EmptyState, ErrorState } from "../components/ui";

const EMPTY_FORM = { name: "", email: "", password: "", role: "Sales Representative", jobTitle: "" };

export default function Users() {
  const dispatch = useDispatch();
  const { items, total, page, pages, loading, error } = useSelector((s) => s.users);
  const { user: me } = useSelector((s) => s.auth);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState(null);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchUsers({ page: 1, limit: 50 }));
  }, [dispatch]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    const payload = editId
      ? { id: editId, name: form.name, role: form.role, jobTitle: form.jobTitle }
      : form;
    const result = editId
      ? await dispatch(updateUser(payload))
      : await dispatch(createUser(payload));
    setSaving(false);
    if (result.error) setFormError(result.payload);
    else {
      dispatch(showToast(editId ? "User updated" : "User created"));
      setShowForm(false);
      setEditId(null);
      setForm(EMPTY_FORM);
      dispatch(fetchUsers({ page: 1, limit: 50 }));
    }
  };

  const toggleActive = async (u) => {
    const result = await dispatch(setUserActive({ id: u._id || u.id, active: !u.isActive }));
    if (result.error) dispatch(showToast(result.payload, "error"));
    else dispatch(showToast(`User ${u.isActive ? "deactivated" : "activated"}`));
  };

  const openEdit = (u) => {
    setEditId(u._id || u.id);
    setForm({ name: u.name, email: u.email, password: "", role: u.role, jobTitle: u.jobTitle || "" });
    setShowForm(true);
    setFormError(null);
  };

  return (
    <>
      <PageHeader
        title="Team"
        subtitle={`${total} users`}
        actions={me.role === "Admin" && (
          <button className="btn" onClick={() => { setEditId(null); setForm(EMPTY_FORM); setShowForm(true); }}>
            + New User
          </button>
        )}
      />

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={() => dispatch(fetchUsers({ page: 1, limit: 50 }))} />
      ) : items.length === 0 ? (
        <EmptyState title="No users" />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {items.map((u) => {
                const id = u._id || u.id;
                return (
                  <tr key={id}>
                    <td className="row-link">{u.name}</td>
                    <td className="cell-muted">{u.email}</td>
                    <td><Badge value={u.role} /></td>
                    <td><Badge value={u.isActive ? "Active" : "Inactive"} /></td>
                    <td>
                      {me.role === "Admin" && id !== me.id && (
                        <div style={{ display: "flex", gap: 6 }}>
                          <button className="btn btn-sm btn-secondary" onClick={() => openEdit(u)}>Edit</button>
                          <button
                            className={`btn btn-sm ${u.isActive ? "btn-danger" : "btn-success"}`}
                            onClick={() => toggleActive(u)}
                          >
                            {u.isActive ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} pages={pages} total={total} onPage={() => {}} />

      {showForm && (
        <Modal title={editId ? "Edit User" : "New User"} onClose={() => { setShowForm(false); setEditId(null); }}>
          {formError && <div className="form-error">{formError}</div>}
          <form onSubmit={submit}>
            <Field label="Name *"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Email *">
              <input type="email" required disabled={!!editId} value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            {!editId && (
              <Field label="Password *">
                <input type="password" required minLength={6} value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </Field>
            )}
            <div className="form-grid">
              <Field label="Role">
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  {["Sales Representative", "Sales Manager", "Admin"].map((r) => <option key={r}>{r}</option>)}
                </select>
              </Field>
              <Field label="Job Title">
                <input value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
              </Field>
            </div>
            <button className="btn" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
