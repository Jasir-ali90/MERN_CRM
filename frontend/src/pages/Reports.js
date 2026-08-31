import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchReports } from "../store/dashboardSlice";
import { fetchUsers } from "../store/usersSlice";
import { PageHeader, StatCard, BarList, Spinner, ErrorState } from "../components/ui";

const fmtMoney = (v) =>
  "$" + Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

export default function Reports() {
  const dispatch = useDispatch();
  const data = useSelector((s) => s.dashboard);
  const { items: users } = useSelector((s) => s.users);
  const [filters, setFilters] = useState({ from: "", to: "", userId: "" });

  useEffect(() => {
    dispatch(fetchUsers({ limit: 100 }));
  }, [dispatch]);

  useEffect(() => {
    const params = {};
    if (filters.from) params.from = filters.from;
    if (filters.to) params.to = filters.to;
    if (filters.userId) params.userId = filters.userId;
    dispatch(fetchReports(params));
  }, [dispatch, filters]);

  const s = data.summary;
  if (data.loading && !s) return <Spinner label="Generating report..." />;
  if (data.error) return <ErrorState message={data.error} onRetry={() => dispatch(fetchReports(filters))} />;
  if (!s) return null;

  return (
    <>
      <PageHeader title="Reports" subtitle="Date-range and per-user sales reporting" />

      <div className="filter-bar">
        <label style={{ alignSelf: "center", fontSize: 13, color: "var(--text-muted)" }}>From</label>
        <input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} />
        <label style={{ alignSelf: "center", fontSize: 13, color: "var(--text-muted)" }}>To</label>
        <input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} />
        <select value={filters.userId} onChange={(e) => setFilters({ ...filters, userId: e.target.value })}>
          <option value="">All sales users</option>
          {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </div>

      <div className="stat-grid">
        <StatCard label="Total Leads" value={s.totalLeads} accent="blue" />
        <StatCard label="Converted Leads" value={s.convertedLeads} accent="green" />
        <StatCard label="Conversion Rate" value={`${s.leadConversionRate}%`} accent="green" />
        <StatCard label="Pipeline Value" value={fmtMoney(s.pipelineValue)} />
        <StatCard label="Weighted Pipeline" value={fmtMoney(s.weightedPipelineValue)} />
        <StatCard label="Won / Lost" value={`${s.wonDeals} / ${s.lostDeals}`} accent="orange" />
        <StatCard label="Overdue Follow-ups" value={s.overdueFollowUps} accent="red" />
        <StatCard label="Closing Soon" value={s.dealsClosingSoon} accent="orange" />
      </div>

      <div className="dash-grid">
        <div className="card">
          <h3 className="card-title">Sales Activity by User</h3>
          <BarList
            data={data.activityByUser.map((a) => ({ user: a.user?.name || "Unknown", count: a.count }))}
            labelKey="user"
          />
        </div>
        <div className="card">
          <h3 className="card-title">Monthly Won Revenue</h3>
          <BarList data={data.monthlyWonRevenue} labelKey="month" valueKey="revenue" format={fmtMoney} />
        </div>
        <div className="card">
          <h3 className="card-title">Leads by Source</h3>
          <BarList data={data.leadsBySource} labelKey="source" />
        </div>
        <div className="card">
          <h3 className="card-title">Deals by Stage</h3>
          <BarList data={data.dealsByStage} labelKey="stage" />
        </div>
      </div>
    </>
  );
}
