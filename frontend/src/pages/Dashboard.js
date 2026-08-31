import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchDashboard } from "../store/dashboardSlice";
import { fetchFollowUps } from "../store/activitiesSlice";
import {
  PageHeader, StatCard, BarList, Spinner, ErrorState,
} from "../components/ui";

const fmtMoney = (v) =>
  "$" + Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

export default function Dashboard() {
  const dispatch = useDispatch();
  const { summary, leadsByStatus, leadsBySource, dealsByStage, monthlyWonRevenue, loading, error } =
    useSelector((s) => s.dashboard);
  const { followUps } = useSelector((s) => s.activities);

  useEffect(() => {
    dispatch(fetchDashboard());
    dispatch(fetchFollowUps());
  }, [dispatch]);

  if (loading && !summary) return <Spinner label="Loading dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={() => dispatch(fetchDashboard())} />;
  if (!summary) return null;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Sales performance at a glance" />

      <div className="stat-grid">
        <StatCard label="Total Leads" value={summary.totalLeads} accent="blue" />
        <StatCard label="Qualified Leads" value={summary.qualifiedLeads} accent="blue" />
        <StatCard label="Active Deals" value={summary.activeDeals} accent="orange" />
        <StatCard label="Won Deals" value={summary.wonDeals} accent="green" />
        <StatCard label="Lost Deals" value={summary.lostDeals} accent="red" />
        <StatCard label="Pipeline Value" value={fmtMoney(summary.pipelineValue)} />
        <StatCard label="Weighted Pipeline" value={fmtMoney(summary.weightedPipelineValue)} />
        <StatCard label="Conversion Rate" value={`${summary.leadConversionRate}%`} accent="green" />
      </div>

      <div className="dash-grid">
        <div className="card">
          <h3 className="card-title">Leads by Status</h3>
          <BarList data={leadsByStatus} labelKey="status" />
        </div>
        <div className="card">
          <h3 className="card-title">Leads by Source</h3>
          <BarList data={leadsBySource} labelKey="source" />
        </div>
        <div className="card">
          <h3 className="card-title">Deals by Pipeline Stage</h3>
          <BarList data={dealsByStage} labelKey="stage" />
        </div>
        <div className="card">
          <h3 className="card-title">Monthly Won Revenue</h3>
          <BarList
            data={monthlyWonRevenue}
            labelKey="month"
            valueKey="revenue"
            format={fmtMoney}
          />
        </div>
        <div className="card">
          <h3 className="card-title">Overdue Follow-ups</h3>
          {followUps.overdue?.length ? (
            <div>
              {followUps.overdue.slice(0, 5).map((a) => (
                <div key={a._id} className="info-row">
                  <span className="info-label">{a.subject}</span>
                  <span className="badge badge-red">
                    Due {new Date(a.dueDate).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="cell-muted">No overdue follow-ups 🎉</p>
          )}
        </div>
        <div className="card">
          <h3 className="card-title">Deals Closing Soon (7 days)</h3>
          <p style={{ fontSize: 30, fontWeight: 700, color: "var(--orange)" }}>
            {summary.dealsClosingSoon}
          </p>
          <p className="cell-muted">
            open deals with an expected close date within the next 7 days
          </p>
        </div>
      </div>
    </>
  );
}
