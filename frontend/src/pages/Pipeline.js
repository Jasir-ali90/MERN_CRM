import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { fetchDeals, changeDealStage, setDealFilters, STAGES } from "../store/dealsSlice";
import { showToast } from "../store/toastSlice";
import {
  PageHeader, Modal, Field, Badge, Spinner, EmptyState, ErrorState, Pagination,
} from "../components/ui";

const fmtMoney = (v) => "$" + Number(v || 0).toLocaleString();

export default function Pipeline() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, total, page, pages, filters, loading, error } = useSelector((s) => s.deals);
  const [view, setView] = useState("kanban");
  const [lostModal, setLostModal] = useState(null); // deal id awaiting lost reason
  const [lostReason, setLostReason] = useState("");
  const [searchInput, setSearchInput] = useState(filters.search);

  useEffect(() => {
    dispatch(fetchDeals({ ...filters, limit: 100 }));
  }, [dispatch, filters]);

  const setFilter = (patch) => dispatch(setDealFilters(patch));

  const moveDeal = (dealId, newStage) => {
    const deal = items.find((d) => d._id === dealId);
    if (!deal || deal.stage === newStage) return;
    if (newStage === "Lost") {
      setLostModal(dealId); // require reason first
      return;
    }
    applyStage(dealId, newStage);
  };

  const applyStage = async (dealId, newStage, extra = {}) => {
    const result = await dispatch(changeDealStage({ id: dealId, stage: newStage, ...extra }));
    if (result.error) dispatch(showToast(result.payload, "error"));
    else dispatch(showToast(`Deal moved to "${newStage}"`));
  };

  const onDragEnd = (result) => {
    const { destination, draggableId } = result;
    if (!destination) return;
    moveDeal(draggableId, destination.droppableId);
  };

  const submitLost = async (e) => {
    e.preventDefault();
    if (!lostReason.trim()) return;
    await applyStage(lostModal, "Lost", { lostReason: lostReason.trim() });
    setLostModal(null);
    setLostReason("");
  };

  const byStage = (stage) => items.filter((d) => d.stage === stage);
  const stageValue = (stage) =>
    byStage(stage).reduce((sum, d) => sum + Number(d.value || 0), 0);

  return (
    <>
      <PageHeader
        title="Sales Pipeline"
        subtitle={`${total} deals`}
        actions={
          <div className="tabs" style={{ margin: 0 }}>
            <button className={`tab ${view === "kanban" ? "active" : ""}`} onClick={() => setView("kanban")}>
              Kanban
            </button>
            <button className={`tab ${view === "table" ? "active" : ""}`} onClick={() => setView("table")}>
              Table
            </button>
          </div>
        }
      />

      <div className="filter-bar">
        <input
          className="filter-search"
          placeholder="Search deals..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && setFilter({ search: searchInput, page: 1 })}
        />
        <select value={filters.stage} onChange={(e) => setFilter({ stage: e.target.value, page: 1 })}>
          <option value="">All stages</option>
          {STAGES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <input type="number" placeholder="Min value" style={{ width: 110 }} value={filters.minValue}
          onChange={(e) => setFilter({ minValue: e.target.value, page: 1 })} />
        <input type="number" placeholder="Max value" style={{ width: 110 }} value={filters.maxValue}
          onChange={(e) => setFilter({ maxValue: e.target.value, page: 1 })} />
        <input type="date" value={filters.closeFrom} onChange={(e) => setFilter({ closeFrom: e.target.value, page: 1 })} />
        <input type="date" value={filters.closeTo} onChange={(e) => setFilter({ closeTo: e.target.value, page: 1 })} />
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={() => dispatch(fetchDeals(filters))} />
      ) : view === "kanban" ? (
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="kanban">
            {STAGES.map((stage) => (
              <div key={stage} className="kanban-col">
                <div className="kanban-col-title">
                  <span>{stage}</span>
                  <span className="kanban-total">
                    {byStage(stage).length} · {fmtMoney(stageValue(stage))}
                  </span>
                </div>
                <Droppable droppableId={stage}>
                  {(provided) => (
                    <div className="kanban-col-body" ref={provided.innerRef} {...provided.droppableProps}>
                      {byStage(stage).map((deal, index) => (
                        <Draggable key={deal._id} draggableId={deal._id} index={index}>
                          {(prov) => (
                            <div
                              className="kanban-card"
                              ref={prov.innerRef}
                              {...prov.draggableProps}
                              {...prov.dragHandleProps}
                              onDoubleClick={() => navigate(`/leads`)}
                              title="Drag to change stage"
                            >
                              <div className="kanban-card-title">{deal.title}</div>
                              <div className="kanban-card-meta">
                                <span>{fmtMoney(deal.value)}</span>
                                <span>{deal.probability}%</span>
                              </div>
                              <div className="cell-muted" style={{ marginTop: 4 }}>
                                {deal.company?.name || deal.contact?.name || "No contact"} · {deal.owner?.name}
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            ))}
          </div>
        </DragDropContext>
      ) : items.length === 0 ? (
        <EmptyState title="No deals found" />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Deal</th><th>Company</th><th>Value</th><th>Stage</th><th>Probability</th><th>Expected Close</th><th>Owner</th><th>Move to</th></tr>
            </thead>
            <tbody>
              {items.map((d) => (
                <tr key={d._id}>
                  <td className="row-link">{d.title}</td>
                  <td className="cell-muted">{d.company?.name || "-"}</td>
                  <td>{fmtMoney(d.value)}</td>
                  <td><Badge value={d.stage} /></td>
                  <td className="cell-muted">{d.probability}%</td>
                  <td className="cell-muted">
                    {d.expectedCloseDate ? new Date(d.expectedCloseDate).toLocaleDateString() : "-"}
                  </td>
                  <td className="cell-muted">{d.owner?.name || "-"}</td>
                  <td>
                    <select
                      value={d.stage}
                      onChange={(e) => moveDeal(d._id, e.target.value)}
                      style={{ padding: "5px 8px", borderRadius: 6, border: "1px solid var(--border)", fontSize: 12 }}
                    >
                      {STAGES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} pages={pages} total={total} onPage={(p) => setFilter({ page: p })} />

      {lostModal && (
        <Modal title="Mark Deal as Lost" onClose={() => { setLostModal(null); setLostReason(""); }}>
          <form onSubmit={submitLost}>
            <Field label="Lost Reason *">
              <textarea
                rows={3}
                required
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                placeholder="Why was this deal lost?"
              />
            </Field>
            <button className="btn btn-danger">Mark Lost</button>
          </form>
        </Modal>
      )}
    </>
  );
}
