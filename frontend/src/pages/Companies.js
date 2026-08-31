import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchCompanies, saveCompany, setCompanyArchived, setCompanyFilters } from "../store/companiesSlice";
import { fetchUsers } from "../store/usersSlice";
import { showToast } from "../store/toastSlice";
import { PageHeader, Modal, Field, Pagination, Spinner, EmptyState, ErrorState } from "../components/ui";

const EMPTY_FORM = { name: "", industry: "", website: "", address: "", owner: "" };

export default function Companies() {
  const dispatch = useDispatch();
  const { items, total, page, pages, filters, loading, error } = useSelector((s) => s.companies);
  const { items: users } = useSelector((s) => s.users);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [searchInput, setSearchInput] = useState(filters.search);

  useEffect(() => {
    dispatch(fetchCompanies(filters));
  }, [dispatch, filters]);

  useEffect(() => {
    dispatch(fetchUsers({ limit: 100 }));
  }, [dispatch]);

  const setFilter = (patch) => dispatch(setCompanyFilters(patch));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    const payload = { ...form, owner: form.owner || undefined };
    const result = await dispatch(saveCompany(payload));
    setSaving(false);
    if (result.error) setFormError(result.payload);
    else {
      dispatch(showToast("Company created"));
      setShowForm(false);
      setForm(EMPTY_FORM);
    }
  };

  const toggleArchive = async (c) => {
    await dispatch(setCompanyArchived({ id: c._id, archived: !c.isArchived }));
    dispatch(showToast(c.isArchived ? "Company restored" : "Company archived"));
  };

  return (
    <>
      <PageHeader
        title="Companies"
        subtitle={`${total} companies`}
        actions={<button className="btn" onClick={() => setShowForm(true)}>+ New Company</button>}
      />

      <div className="filter-bar">
        <input
          className="filter-search"
          placeholder="Search companies..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && setFilter({ search: searchInput, page: 1 })}
        />
        <select value={filters.archived} onChange={(e) => setFilter({ archived: e.target.value, page: 1 })}>
          <option value="false">Active</option>
          <option value="true">Archived</option>
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={() => dispatch(fetchCompanies(filters))} />
      ) : items.length === 0 ? (
        <EmptyState title="No companies found" />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Industry</th><th>Website</th><th>Account Owner</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c._id}>
                  <td className="row-link">{c.name}</td>
                  <td className="cell-muted">{c.industry || "-"}</td>
                  <td className="cell-muted">{c.website || "-"}</td>
                  <td className="cell-muted">{c.owner?.name || "-"}</td>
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
        <Modal title="New Company" onClose={() => setShowForm(false)}>
          {formError && <div className="form-error">{formError}</div>}
          <form onSubmit={submit}>
            <Field label="Name *"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <div className="form-grid">
              <Field label="Industry"><input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} /></Field>
              <Field label="Website"><input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></Field>
            </div>
            <Field label="Address"><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
            <Field label="Account Owner">
              <select value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })}>
                <option value="">Select user...</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </Field>
            <button className="btn" disabled={saving}>{saving ? "Saving..." : "Save Company"}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
