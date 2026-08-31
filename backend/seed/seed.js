/* Seed script - creates test accounts and sample data.
   Usage:  npm run seed   (from the backend folder)
   All data is fictional - no real customer information. */

const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();
const connectDB = require("../config/db");
const User = require("../models/User");
const Company = require("../models/Company");
const Contact = require("../models/Contact");
const Lead = require("../models/Lead");
const Deal = require("../models/Deal");
const Activity = require("../models/Activity");
const Notification = require("../models/Notification");

const daysAgo = (n) => new Date(Date.now() - n * 86400000);
const daysAhead = (n) => new Date(Date.now() + n * 86400000);

const seed = async () => {
  await connectDB();

  // Clean existing data
  await Promise.all([
    User.deleteMany({}), Company.deleteMany({}), Contact.deleteMany({}),
    Lead.deleteMany({}), Deal.deleteMany({}), Activity.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  console.log("Cleared existing data");

  // ---------- Users ----------
  const [admin, manager, rep1, rep2] = await User.create([
    { name: "Admin User", email: "admin@crm.test", password: "Password123!", role: "Admin", jobTitle: "System Administrator" },
    { name: "Maya Sales", email: "manager@crm.test", password: "Password123!", role: "Sales Manager", jobTitle: "Sales Manager" },
    { name: "Ravi Rep", email: "rep@crm.test", password: "Password123!", role: "Sales Representative", jobTitle: "Account Executive" },
    { name: "Sara Rep", email: "rep2@crm.test", password: "Password123!", role: "Sales Representative", jobTitle: "Account Executive" },
  ]);
  console.log("Users created");

  // ---------- Companies ----------
  const companies = await Company.create([
    { name: "Acme Industries", industry: "Manufacturing", website: "https://acme.example.com", address: "12 Factory Road, Springfield", owner: manager },
    { name: "Globex Corp", industry: "Technology", website: "https://globex.example.com", address: "500 Tech Avenue, Metropolis", owner: manager },
    { name: "Initech Solutions", industry: "Software", website: "https://initech.example.com", address: "9 Cubicle Lane, Austin", owner: rep1 },
    { name: "Umbrella Retail", industry: "Retail", website: "https://umbrella.example.com", address: "77 Market Street, Gotham", owner: rep2 },
  ]);

  // ---------- Contacts ----------
  const contacts = await Contact.create([
    { name: "John Smith", email: "john.smith@acme.example.com", phone: "+1-555-0101", jobTitle: "Procurement Head", address: "Springfield", company: companies[0]._id, notes: "Prefers email contact", createdBy: rep1 },
    { name: "Emma Wilson", email: "emma.wilson@globex.example.com", phone: "+1-555-0102", jobTitle: "CTO", address: "Metropolis", company: companies[1]._id, notes: "Interested in enterprise plan", createdBy: manager },
    { name: "Raj Patel", email: "raj.patel@initech.example.com", phone: "+1-555-0103", jobTitle: "Operations Manager", address: "Austin", company: companies[2]._id, createdBy: rep1 },
    { name: "Lena Cruz", email: "lena.cruz@umbrella.example.com", phone: "+1-555-0104", jobTitle: "Store Director", address: "Gotham", company: companies[3]._id, createdBy: rep2 },
    { name: "Mark Lee", email: "mark.lee@freelance.example.com", phone: "+1-555-0105", jobTitle: "Consultant", createdBy: rep1 },
  ]);
  console.log("Companies and contacts created");

  // ---------- Leads (spread across statuses, priorities, sources) ----------
  const leads = await Lead.create([
    { name: "David Chen", company: "Acme Industries", email: "david.chen@acme.example.com", phone: "+1-555-0201", source: "Website", interest: "CRM Starter Plan", estimatedValue: 5000, priority: "High", status: "New", assignedTo: rep1, createdBy: manager, assignmentHistory: [{ fromUser: null, toUser: rep1, at: daysAgo(10) }], createdAt: daysAgo(10) },
    { name: "Priya Nair", company: "Globex Corp", email: "priya.nair@globex.example.com", phone: "+1-555-0202", source: "Referral", interest: "CRM Enterprise", estimatedValue: 25000, priority: "Urgent", status: "Contacted", assignedTo: rep1, createdBy: manager, assignmentHistory: [{ fromUser: null, toUser: rep1, at: daysAgo(8) }], createdAt: daysAgo(8) },
    { name: "Tom Alvarez", company: "Initech Solutions", email: "tom.alvarez@initech.example.com", phone: "+1-555-0203", source: "Cold Call", interest: "CRM Professional", estimatedValue: 12000, priority: "Medium", status: "Qualified", assignedTo: rep1, createdBy: rep1, assignmentHistory: [{ fromUser: null, toUser: rep1, at: daysAgo(15) }], createdAt: daysAgo(15) },
    { name: "Grace Kim", company: "Umbrella Retail", email: "grace.kim@umbrella.example.com", phone: "+1-555-0204", source: "Campaign", interest: "Retail CRM Bundle", estimatedValue: 8000, priority: "High", status: "Qualified", assignedTo: rep2, createdBy: manager, assignmentHistory: [{ fromUser: null, toUser: rep2, at: daysAgo(12) }], createdAt: daysAgo(12) },
    { name: "Omar Farouk", company: "Wayne Logistics", email: "omar.farouk@wayne.example.com", phone: "+1-555-0205", source: "Social Media", interest: "Lead Management Add-on", estimatedValue: 3000, priority: "Low", status: "New", assignedTo: rep2, createdBy: rep2, assignmentHistory: [{ fromUser: null, toUser: rep2, at: daysAgo(5) }], createdAt: daysAgo(5) },
    { name: "Nina Rossi", company: "Stark Manufacturing", email: "nina.rossi@stark.example.com", phone: "+1-555-0206", source: "Walk-in", interest: "CRM Starter Plan", estimatedValue: 4500, priority: "Medium", status: "Unqualified", assignedTo: rep1, createdBy: rep1, assignmentHistory: [{ fromUser: null, toUser: rep1, at: daysAgo(20) }], createdAt: daysAgo(20) },
    { name: "Alex Brown", company: "Cyberdyne Systems", email: "alex.brown@cyberdyne.example.com", phone: "+1-555-0207", source: "Referral", interest: "CRM Enterprise", estimatedValue: 30000, priority: "Urgent", status: "Converted", assignedTo: rep1, createdBy: manager, contact: contacts[1]._id, assignmentHistory: [{ fromUser: null, toUser: rep1, at: daysAgo(30) }], createdAt: daysAgo(30) },
    { name: "Fatima Zahra", company: "Wonka Foods", email: "fatima.zahra@wonka.example.com", phone: "+1-555-0208", source: "Campaign", interest: "Sales Analytics", estimatedValue: 7000, priority: "Medium", status: "Contacted", assignedTo: rep1, createdBy: manager, assignmentHistory: [{ fromUser: null, toUser: rep2, at: daysAgo(6) }, { fromUser: rep2, toUser: rep1, at: daysAgo(3) }], createdAt: daysAgo(6) },
  ]);
  console.log("Leads created");

  // ---------- Deals (spread across all pipeline stages) ----------
  const deals = await Deal.create([
    { title: "Acme CRM Rollout", contact: contacts[0]._id, company: companies[0]._id, owner: rep1, stage: "Proposal Sent", value: 15000, expectedCloseDate: daysAhead(20), probability: 55, products: ["CRM Starter", "Onboarding"], stageHistory: [{ stage: "New Opportunity", at: daysAgo(14), by: rep1 }, { stage: "Qualified", at: daysAgo(10), by: rep1 }, { stage: "Proposal Sent", at: daysAgo(4), by: rep1 }], createdBy: rep1, createdAt: daysAgo(14) },
    { title: "Globex Enterprise Deal", contact: contacts[1]._id, company: companies[1]._id, owner: manager, stage: "Negotiation", value: 48000, expectedCloseDate: daysAhead(10), probability: 75, products: ["CRM Enterprise", "Support SLA"], stageHistory: [{ stage: "New Opportunity", at: daysAgo(25), by: manager }, { stage: "Qualified", at: daysAgo(18), by: manager }, { stage: "Proposal Sent", at: daysAgo(12), by: manager }, { stage: "Negotiation", at: daysAgo(6), by: manager }], createdBy: manager, createdAt: daysAgo(25) },
    { title: "Initech Sales Automation", contact: contacts[2]._id, company: companies[2]._id, owner: rep1, stage: "Qualified", value: 9000, expectedCloseDate: daysAhead(35), probability: 30, products: ["Workflow Automation"], stageHistory: [{ stage: "New Opportunity", at: daysAgo(8), by: rep1 }, { stage: "Qualified", at: daysAgo(3), by: rep1 }], createdBy: rep1, createdAt: daysAgo(8) },
    { title: "Umbrella Retail Bundle", contact: contacts[3]._id, company: companies[3]._id, owner: rep2, stage: "New Opportunity", value: 12000, expectedCloseDate: daysAhead(45), probability: 10, products: ["Retail CRM", "Training"], stageHistory: [{ stage: "New Opportunity", at: daysAgo(3), by: rep2 }], createdBy: rep2, createdAt: daysAgo(3) },
  ]);
  console.log("Deals part 1 created");

  const closedDeals = await Deal.create([
    { title: "Wayne Logistics Pilot", owner: rep2, stage: "Won", value: 6000, expectedCloseDate: daysAgo(20), probability: 100, actualCloseDate: daysAgo(18), products: ["Pilot License"], notes: "Pilot converted to annual contract", stageHistory: [{ stage: "New Opportunity", at: daysAgo(40), by: rep2 }, { stage: "Won", at: daysAgo(18), by: rep2 }], createdBy: rep2, createdAt: daysAgo(40) },
    { title: "Stark Plant Subscription", owner: rep1, stage: "Won", value: 18000, expectedCloseDate: daysAgo(40), probability: 100, actualCloseDate: daysAgo(35), products: ["CRM Professional"], stageHistory: [{ stage: "New Opportunity", at: daysAgo(60), by: rep1 }, { stage: "Won", at: daysAgo(35), by: rep1 }], createdBy: rep1, createdAt: daysAgo(60) },
    { title: "Cyberdyne Full Suite", contact: contacts[1]._id, company: companies[1]._id, owner: rep2, stage: "Lost", value: 40000, probability: 0, lostReason: "Chose a competitor with lower pricing", notes: "Price was the deciding factor", stageHistory: [{ stage: "New Opportunity", at: daysAgo(50), by: rep2 }, { stage: "Lost", at: daysAgo(22), by: rep2 }], createdBy: rep2, createdAt: daysAgo(50) },
    { title: "Oscorp Analytics Add-on", owner: rep1, stage: "Proposal Sent", value: 7500, expectedCloseDate: daysAhead(2), probability: 55, products: ["Analytics Module"], stageHistory: [{ stage: "New Opportunity", at: daysAgo(18), by: rep1 }, { stage: "Proposal Sent", at: daysAgo(2), by: rep1 }], createdBy: rep1, createdAt: daysAgo(18) },
  ]);
  deals.push(...closedDeals);
  console.log("Deals created");

  // ---------- Activities (calls, meetings, emails, tasks; incl. overdue) ----------
  await Activity.create([
    { type: "Call", subject: "Intro call with David Chen", description: "Discussed starter plan requirements", dateTime: daysAgo(9), outcome: "Interested, wants pricing", owner: rep1, relatedModel: "Lead", relatedId: leads[0]._id },
    { type: "Email", subject: "Sent pricing sheet", dateTime: daysAgo(7), outcome: "Delivered", owner: rep1, relatedModel: "Lead", relatedId: leads[0]._id },
    { type: "Meeting", subject: "Demo for Globex team", description: "Full product walkthrough", dateTime: daysAgo(5), outcome: "Very positive", owner: rep1, relatedModel: "Lead", relatedId: leads[1]._id },
    { type: "Task", subject: "Send follow-up proposal to Tom", description: "Follow up on qualified lead", dateTime: daysAgo(2), owner: rep1, relatedModel: "Lead", relatedId: leads[2]._id, dueDate: daysAgo(2), reminder: true },
    { type: "Task", subject: "Call Grace Kim about bundle", dateTime: daysAhead(0), owner: rep2, relatedModel: "Lead", relatedId: leads[3]._id, dueDate: new Date(), reminder: true },
    { type: "Task", subject: "Prepare Omar onboarding docs", dateTime: daysAgo(1), owner: rep2, relatedModel: "Lead", relatedId: leads[4]._id, dueDate: daysAhead(3) },
    { type: "Call", subject: "Acme proposal discussion", dateTime: daysAgo(4), outcome: "Requested 10% discount", owner: rep1, relatedModel: "Deal", relatedId: deals[0]._id },
    { type: "Meeting", subject: "Negotiation round 2 - Globex", dateTime: daysAgo(6), outcome: "Verbal agreement on price", owner: manager, relatedModel: "Deal", relatedId: deals[1]._id },
    { type: "Email", subject: "Initech requirements checklist", dateTime: daysAgo(3), owner: rep1, relatedModel: "Deal", relatedId: deals[2]._id },
    { type: "Task", subject: "Chase Oscorp for signature", dateTime: daysAgo(4), owner: rep1, relatedModel: "Deal", relatedId: deals[7]._id, dueDate: daysAgo(1), reminder: true },
    { type: "Note", subject: "Wayne pilot completed", description: "Closed Won", dateTime: daysAgo(18), owner: rep2, relatedModel: "Deal", relatedId: deals[4]._id },
    { type: "Note", subject: "Cyberdyne lost to competitor", description: "Price objection", dateTime: daysAgo(22), owner: rep2, relatedModel: "Deal", relatedId: deals[6]._id },
  ]);
  console.log("Activities created");

  // ---------- Notifications ----------
  await Notification.create([
    { user: rep1, type: "lead-assigned", message: 'Lead "Fatima Zahra" has been assigned to you.', link: `/leads/${leads[7]._id}` },
    { user: rep1, type: "followup-due", message: "You have overdue follow-ups.", link: "/activities" },
    { user: rep2, type: "deal-lost", message: 'Deal "Cyberdyne Full Suite" was marked Lost. Reason: Chose a competitor with lower pricing', link: `/deals/${deals[6]._id}` },
    { user: manager, type: "deal-won", message: 'Deal "Wayne Logistics Pilot" was marked Won.', link: `/deals/${deals[4]._id}` },
  ]);
  console.log("Notifications created");

  console.log("\n========================================");
  console.log("Seed complete! Test accounts:");
  console.log("  Admin:              admin@crm.test   / Password123!");
  console.log("  Sales Manager:      manager@crm.test / Password123!");
  console.log("  Sales Rep:          rep@crm.test     / Password123!");
  console.log("  Sales Rep 2:        rep2@crm.test    / Password123!");
  console.log("========================================\n");





  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
