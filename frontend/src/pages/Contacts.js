import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  fetchContacts, saveContact, setContactArchived, setContactFilters,
} from "../store/contactsSlice";
import { showToast } from "../store/toastSlice";
import {
  PageHeader, Modal, Field, Pagination, Spinner, EmptyState, ErrorState,
} from "../components/ui";

const EMPTY_FORM = { name: "", email: "", phone: "", jobTitle: "", address: "", notes: "" };

export default function Contacts() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, total, page, pages, filters, loading, error } = useSelector((s) => s.contacts);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [searchInput, setSearchInput] = useState(filters.search);

  useEffect(() => {
    dispatch(fetchContacts(filters));
  }, [dispatch, filters]);

  const setFilter = (patch) => dispatch(setContactFilters(patch));

  const submitForm = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const result = await dispatch(saveContact(form));
      if (result.error) {
        setFormError(result.payload);
      } else {
        dispatch(showToast("Contact created successfully"));
        setShowForm(false);
        setForm(EMPTY_FORM);
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (c) => {
    await dispatch(setContactArchived({ id: c._id, archived: !c.isArchived }));
    dispatch(showToast(c.isArchived ? "Contact restored" : "Contact archived"));
  };

  return (
    <>
      <PageHeader
        title="Contacts"
        subtitle={`${total} contacts`}
        actions={
          <button className="btn" onClick={() => setShowForm(true)}>+ New Contact</button>
        }
      />

      <div className="filter-bar">
        <input
          className="filter-search"
          placeholder="Search name, email, phone..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && setFilter({ search: searchInput, page: 1 })}
        />
        <select value={filters.archived} onChange={(e) => setFilter({ archived: e.target.value, page: 1 })}>
          <option value="false">Active</option>
          <option value="true">Archived</option>
        </select>
        <select value={filters.sortBy + "," + filters.order} onChange={(e) => {
          const [sortBy, order] = e.target.value.split(",");
          setFilter({ sortBy, order });
        }}>
          <option value="createdAt,desc">Newest first</option>
          <option value="createdAt,asc">Oldest first</option>
          <option value="name,asc">Name A–Z</option>
          <option value="name,desc">Name Z–A</option>
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={() => dispatch(fetchContacts(filters))} />
      ) : items.length === 0 ? (
        <EmptyState title="No contacts found" hint="Adjust your filters or create a new contact" />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th><th>Email</th><th>Phone</th><th>Job Title</th><th>Company</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c._id}>
                  <td className="row-link" onClick={() => navigate(`/contacts/${c._id}`)}>{c.name}</td>
                  <td className="cell-muted">{c.email}</td>
                  <td className="cell-muted">{c.phone || "-"}</td>
                  <td className="cell-muted">{c.jobTitle || "-"}</td>
                  <td className="cell-muted">{c.company?.name || "-"}</td>
                  <td>
                    <button className="btn btn-sm btn-secondary" onClick={() => toggleArchive(c)}>
                      {c.isArchived ? "Restore" : "Archive"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} pages={pages} total={total} onPage={(p) => setFilter({ page: p })} />

      {showForm && (
        <Modal title="New Contact" onClose={() => setShowForm(false)}>
          {formError && <div className="form-error">{formError}</div>}
          <form onSubmit={submitForm}>
            <div className="form-grid">
              <Field label="Name *">
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="Email *">
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </Field>
              <Field label="Phone">
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </Field>
              <Field label="Job Title">
                <input value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
              </Field>
            </div>
            <Field label="Address">
              <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </Field>
            <Field label="Notes">
              <textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
            <button className="btn" disabled={saving}>{saving ? "Saving..." : "Save Contact"}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
