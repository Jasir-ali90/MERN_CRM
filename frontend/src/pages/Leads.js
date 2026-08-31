import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { fetchLeads, saveLead, setLeadFilters } from "../store/leadsSlice";
import { fetchUsers } from "../store/usersSlice";
import { showToast } from "../store/toastSlice";
import {
  PageHeader, Modal, Field, Badge, Pagination, Spinner, EmptyState, ErrorState,
} from "../components/ui";

const EMPTY_FORM = {
  name: "", company: "", email: "", phone: "", source: "Website",
  interest: "", estimatedValue: "", priority: "Medium", notes: "", assignedTo: "",
};

export default function Leads() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, total, page, pages, filters, loading, error } = useSelector((s) => s.leads);
  const { user } = useSelector((s) => s.auth);
  const { items: users } = useSelector((s) => s.users);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [searchInput, setSearchInput] = useState(filters.search);

  const canAssign = user?.role === "Admin" || user?.role === "Sales Manager";

  useEffect(() => {
    dispatch(fetchLeads(filters));
  }, [dispatch, filters]);

  useEffect(() => {
    if (canAssign) dispatch(fetchUsers({ limit: 100 }));
  }, [dispatch, canAssign]);

  const setFilter = (patch) => dispatch(setLeadFilters(patch));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    const payload = {
      ...form,
      estimatedValue: Number(form.estimatedValue) || 0,
      assignedTo: canAssign && form.assignedTo ? form.assignedTo : undefined,
    };
    const result = await dispatch(saveLead(payload));
    setSaving(false);
    if (result.error) setFormError(result.payload);
    else {
      dispatch(showToast("Lead created"));
      setShowForm(false);
      setForm(EMPTY_FORM);
    }
  };

  return (
    <>
      <PageHeader
        title="Leads"
        subtitle={`${total} leads`}
        actions={<button className="btn" onClick={() => setShowForm(true)}>+ New Lead</button>}
      />

      <div className="filter-bar">
        <input
          className="filter-search"
          placeholder="Search leads..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && setFilter({ search: searchInput, page: 1 })}
        />
        <select value={filters.status} onChange={(e) => setFilter({ status: e.target.value, page: 1 })}>
          <option value="">All statuses</option>
          {["New", "Contacted", "Qualified", "Unqualified", "Converted"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select value={filters.source} onChange={(e) => setFilter({ source: e.target.value, page: 1 })}>
          <option value="">All sources</option>
          {["Website", "Referral", "Cold Call", "Campaign", "Social Media", "Walk-in", "Other"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select value={filters.priority} onChange={(e) => setFilter({ priority: e.target.value, page: 1 })}>
          <option value="">All priorities</option>
          {["Low", "Medium", "High", "Urgent"].map((p) => <option key={p}>{p}</option>)}
        </select>
        {canAssign && (
          <select value={filters.assignedTo} onChange={(e) => setFilter({ assignedTo: e.target.value, page: 1 })}>
            <option value="">All owners</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        )}
        <select value={filters.sortBy + "," + filters.order} onChange={(e) => {
          const [sortBy, order] = e.target.value.split(",");
          setFilter({ sortBy, order });
        }}>
          <option value="createdAt,desc">Newest first</option>
          <option value="createdAt,asc">Oldest first</option>
          <option value="estimatedValue,desc">Highest value</option>
          <option value="name,asc">Name A–Z</option>
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={() => dispatch(fetchLeads(filters))} />
      ) : items.length === 0 ? (
        <EmptyState title="No leads found" hint="Adjust filters or create your first lead" />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Company</th><th>Interest</th><th>Value</th><th>Priority</th><th>Status</th><th>Owner</th></tr>
            </thead>
            <tbody>
              {items.map((l) => (
                <tr key={l._id}>
                  <td className="row-link" onClick={() => navigate(`/leads/${l._id}`)}>{l.name}</td>
                  <td className="cell-muted">{l.company || "-"}</td>
                  <td className="cell-muted">{l.interest || "-"}</td>
                  <td>${Number(l.estimatedValue).toLocaleString()}</td>
                  <td><Badge value={l.priority} /></td>
                  <td><Badge value={l.status} /></td>
                  <td className="cell-muted">{l.assignedTo?.name || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} pages={pages} total={total} onPage={(p) => setFilter({ page: p })} />

      {showForm && (
        <Modal title="New Lead" onClose={() => setShowForm(false)} wide>
          {formError && <div className="form-error">{formError}</div>}
          <form onSubmit={submit}>
            <div className="form-grid">
              <Field label="Lead Name *"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
              <Field label="Company"><input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
              <Field label="Email"><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
              <Field label="Phone"><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
              <Field label="Source">
                <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                  {["Website", "Referral", "Cold Call", "Campaign", "Social Media", "Walk-in", "Other"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="Interest"><input value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })} /></Field>
              <Field label="Estimated Value ($)"><input type="number" min="0" value={form.estimatedValue} onChange={(e) => setForm({ ...form, estimatedValue: e.target.value })} /></Field>
              <Field label="Priority">
                <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                  {["Low", "Medium", "High", "Urgent"].map((p) => <option key={p}>{p}</option>)}
                </select>
              </Field>
              {canAssign && (
                <Field label="Assign To">
                  <select value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}>
                    <option value="">Me</option>
                    {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </Field>
              )}
            </div>
            <Field label="Notes"><textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
            <button className="btn" disabled={saving}>{saving ? "Saving..." : "Save Lead"}</button>
          </form>
        </Modal>
      )}

    </>
  );
}
