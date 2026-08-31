import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import api from "../api/axios";
import { EmptyState, Badge, Spinner } from "../components/ui";

export default function SearchResults() {
  const [params] = useSearchParams();
  const q = params.get("q") || "";
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q) return;
    setLoading(true);
    api
      .get("/search", { params: { q } })
      .then(({ data }) => setResults(data.results))
      .catch(() => setResults({ contacts: [], companies: [], leads: [], deals: [] }))
      .finally(() => setLoading(false));
  }, [q]);

  if (loading) return <Spinner label="Searching..." />;
  if (!q) return <EmptyState title="Type something in the search bar" />;
  if (!results) return null;

  const total =
    results.contacts.length + results.companies.length + results.leads.length + results.deals.length;

  return (
    <>
      <h1 style={{ marginBottom: 16 }}>
        Search results for "{q}" <span className="cell-muted">({total})</span>
      </h1>
      {total === 0 && <EmptyState title="No matches found" hint="Try a different name, email or company" />}

      {results.leads.length > 0 && (
        <div className="card">
          <h3 className="card-title">Leads</h3>
          {results.leads.map((l) => (
            <div key={l._id} className="info-row">
              <Link to={`/leads/${l._id}`} className="row-link">{l.name}</Link>
              <span><Badge value={l.status} /> <Badge value={l.priority} /></span>
            </div>
          ))}
        </div>
      )}
      {results.contacts.length > 0 && (
        <div className="card">
          <h3 className="card-title">Contacts</h3>
          {results.contacts.map((c) => (
            <div key={c._id} className="info-row">
              <Link to={`/contacts/${c._id}`} className="row-link">{c.name}</Link>
              <span className="cell-muted">{c.email}</span>
            </div>
          ))}
        </div>
      )}
      {results.companies.length > 0 && (
        <div className="card">
          <h3 className="card-title">Companies</h3>
          {results.companies.map((c) => (
            <div key={c._id} className="info-row">
              <span className="row-link">{c.name}</span>
              <span className="cell-muted">{c.industry}</span>
            </div>
          ))}
        </div>
      )}
      {results.deals.length > 0 && (
        <div className="card">
          <h3 className="card-title">Deals</h3>
          {results.deals.map((d) => (
            <div key={d._id} className="info-row">
              <span className="row-link">{d.title}</span>
              <span><Badge value={d.stage} /> ${Number(d.value).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
