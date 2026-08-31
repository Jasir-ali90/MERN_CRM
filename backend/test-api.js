/* Quick API smoke test - run with:  node test-api.js  (server + mongo must be running) */
const BASE = "http://localhost:5000/api";
let token, managerToken, repToken;

const api = async (method, path, body, tok) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

const results = [];
const check = (name, cond, extra = "") => {
  results.push(`${cond ? "PASS" : "FAIL"} - ${name} ${extra}`);
  return cond;
};

(async () => {
  // 1. Unauthorized access blocked
  const noAuth = await api("GET", "/contacts");
  check("Unauthorized blocked (401)", noAuth.status === 401);

  // 2. Login all roles
  const adminLogin = await api("POST", "/auth/login", { email: "admin@crm.test", password: "Password123!" });
  const mgrLogin = await api("POST", "/auth/login", { email: "manager@crm.test", password: "Password123!" });
  const repLogin = await api("POST", "/auth/login", { email: "rep@crm.test", password: "Password123!" });
  token = adminLogin.data.token;
  managerToken = mgrLogin.data.token;
  repToken = repLogin.data.token;
  check("Admin login", adminLogin.status === 200 && !!token);
  check("Manager login", mgrLogin.status === 200 && !!managerToken);
  check("Rep login", repLogin.status === 200 && !!repToken);

  // 3. Bad login rejected
  const badLogin = await api("POST", "/auth/login", { email: "admin@crm.test", password: "wrong" });
  check("Bad password rejected (401)", badLogin.status === 401);

  // 4. Duplicate contact email rejected
  const dup = await api("POST", "/contacts", { name: "Dup Test", email: "john.smith@acme.example.com" }, token);
  check("Duplicate contact email rejected (400)", dup.status === 400, `(${dup.data.message})`);

  // 5. Create + list + pagination + archive
  const created = await api("POST", "/contacts", { name: "Test Person", email: `test${Date.now()}@x.example.com`, phone: "123" }, token);
  check("Create contact (201)", created.status === 201);
  const list = await api("GET", "/contacts?page=1&limit=2&sortBy=name&order=asc", null, token);
  check("Contacts list + pagination", list.status === 200 && list.data.items.length <= 2 && list.data.total > 0, `(total=${list.data.total})`);
  await api("PATCH", `/contacts/${created.data.contact._id}/archive`, null, token);
  const archList = await api("GET", "/contacts?archived=true", null, token);
  check("Archive + archived filter", archList.status === 200 && archList.data.items.some((c) => c._id === created.data.contact._id));

  // 6. Lead assignment + history
  const leads = await api("GET", "/leads?limit=50", null, token);
  const users = await api("GET", "/users", null, token);
  const rep2Id = users.data.items.find((u) => u.email === "rep2@crm.test").id;
  const rep2 = { id: rep2Id };
  // Pick a lead currently NOT assigned to rep2 so reassignment is valid
  const lead = leads.data.items.find(
    (l) => l.status !== "Converted" && String(l.assignedTo?._id || l.assignedTo) !== String(rep2Id)
  );
  const reassigned = await api("PATCH", `/leads/${lead._id}/assign`, { assignedTo: rep2.id }, managerToken);
  check("Lead reassignment", reassigned.status === 200, reassigned.status !== 200 ? JSON.stringify(reassigned.data) : "");
  const leadDetail = await api("GET", `/leads/${lead._id}`, null, token);
  check("Assignment history preserved", leadDetail.data.lead.assignmentHistory.length >= 2);
  const repReassign = await api("PATCH", `/leads/${lead._id}/assign`, { assignedTo: users.data.items[0].id }, repToken);
  check("Rep cannot reassign (403)", repReassign.status === 403);

  // 7. Rep isolation - rep only sees own leads
  const repLeads = await api("GET", "/leads?limit=100", null, repToken);
  check("Rep sees only own leads", repLeads.data.items.every((l) => {
    const owner = l.assignedTo?._id || l.assignedTo;
    return String(owner) === String(repLogin.data.user.id);
  }));

  // 8. Lead conversion (dedupe)
  const convLead = await api("POST", "/leads", { name: "Convert Test", company: "ConvertCo", email: `conv${Date.now()}@x.example.com`, estimatedValue: 1000, status: "Qualified" }, token);
  const conv = await api("POST", `/leads/${convLead.data.lead._id}/convert`, {}, token);
  check("Lead conversion creates records", conv.status === 201 && conv.data.contact && conv.data.deal);
  const conv2 = await api("POST", `/leads/${convLead.data.lead._id}/convert`, {}, token);
  check("Double conversion rejected (400)", conv2.status === 400);

  // 9. Deal stage validation
  const dealId = conv.data.deal._id;
  const lostNoReason = await api("PATCH", `/deals/${dealId}/stage`, { stage: "Lost" }, token);
  check("Lost without reason rejected (400)", lostNoReason.status === 400);
  const lost = await api("PATCH", `/deals/${dealId}/stage`, { stage: "Lost", lostReason: "Testing" }, token);
  check("Lost with reason OK", lost.status === 200 && lost.data.deal.lostReason === "Testing");
  const won = await api("PATCH", `/deals/${dealId}/stage`, { stage: "Won" }, token);
  check("Won auto-sets actualCloseDate", won.status === 200 && !!won.data.deal.actualCloseDate, JSON.stringify(won.data));
  const dealDetail = await api("GET", `/deals/${dealId}`, null, token);
  check("Stage history recorded", dealDetail.data.deal.stageHistory.length >= 3);

  // 10. Follow-ups buckets
  const fu = await api("GET", "/activities/follow-ups", null, token);
  check("Follow-up buckets", fu.status === 200 && Array.isArray(fu.data.overdue) && Array.isArray(fu.data.dueToday) && Array.isArray(fu.data.upcoming), `(overdue=${fu.data.overdue.length}, today=${fu.data.dueToday.length})`);

  // 11. Dashboard totals
  const dash = await api("GET", "/dashboard", null, token);
  const s = dash.data.summary;
  check("Dashboard totals", dash.status === 200 && s.totalLeads > 0 && s.wonDeals > 0 && s.pipelineValue > 0, `(leads=${s.totalLeads}, won=${s.wonDeals}, pipeline=${s.pipelineValue}, weighted=${s.weightedPipelineValue})`);
  check("Conversion rate calc", typeof s.leadConversionRate === "number", `(${s.leadConversionRate}%)`);

  // 12. Global search
  const search = await api("GET", "/search?q=globex", null, token);
  check("Global search", search.status === 200 && (search.data.results.companies.length > 0 || search.data.results.leads.length > 0), JSON.stringify(search.data).slice(0, 200));

  // 13. Reports (admin)
  const rep = await api("GET", "/reports?from=2020-01-01&to=2030-01-01", null, token);
  check("Reports endpoint", rep.status === 200 && rep.data.summary.totalLeads > 0);
  const repDenied = await api("GET", "/reports", null, repToken);
  check("Rep denied reports (403)", repDenied.status === 403);

  // 14. Notifications
  const notif = await api("GET", "/notifications", null, repToken);
  check("Notifications list", notif.status === 200 && notif.data.notifications.length >= 0);



  console.log(results.join("\n"));
  const failed = results.filter((r) => r.startsWith("FAIL")).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed > 0 ? 1 : 0);
})().catch((e) => {
  console.error("Test crashed:", e);
  process.exit(1);
});
