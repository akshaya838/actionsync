// ========================================================
// ActionSync — rich demo content
// Run this AFTER seed.js (needs the Organizer/Admin accounts to already exist).
// Adds a month of realistic meetings + action items to the real database, so
// the Dashboard/Meetings/Action Items pages have real content to show instead
// of looking empty on a fresh install.
// Safe to run more than once — it clears out anything it seeded before
// (tagged isDemo:true) and re-adds a fresh batch, without touching real data.
// ========================================================

const organizer = db.users.findOne({ email: "organizer@actionsync.app" });
const admin = db.users.findOne({ email: "admin@actionsync.app" });
if (!organizer || !admin) {
  print("ERROR: run seed.js first — the Organizer/Admin accounts must exist.");
  quit(1);
}

// Clear any demo content from a previous run of this script.
const oldDemoMeetings = db.meetings.find({ isDemo: true }).toArray().map(m => m._id);
db.actionitems.deleteMany({ meeting: { $in: oldDemoMeetings } });
db.meetings.deleteMany({ isDemo: true });

function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return d; }
function code() {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = ""; for (let i = 0; i < 5; i++) s += c[Math.floor(Math.random() * c.length)];
  return "ASX-" + s;
}

const specs = [
  { daysAgo: 26, title: "ActionSync Kickoff", type: "Project Planning", people: ["Akshaya", "Suresh", "Priya"],
    summary: "The team scoped the ActionSync MVP and agreed on a MERN stack with a rule-based meeting analysis layer.",
    points: ["Overall product scope", "Tech stack selection", "Team roles"],
    decisions: ["MERN stack approved", "Rule-based analyzer chosen over a paid AI API"],
    topics: ["Scope", "Stack", "Roles"],
    actions: [["Draft the project charter", "Akshaya", "High", "Pending"], ["Set up MongoDB Atlas", "Priya", "High", "Completed"]] },
  { daysAgo: 22, title: "Database Design Review", type: "Review", people: ["Priya", "Suresh"],
    summary: "Priya walked through the Mongoose schema. The team agreed to embed transcript segments but keep action items in a separate collection.",
    points: ["Schema structure", "Transcript storage approach"],
    decisions: ["Transcript stays embedded on Meeting", "ActionItem stays a separate collection"],
    topics: ["Schema", "MongoDB"],
    actions: [["Finalize ActionItem schema", "Priya", "Medium", "Completed"]] },
  { daysAgo: 18, title: "Sprint Planning — Week 1", type: "Standup", people: ["Akshaya", "Suresh", "Priya"],
    summary: "Sprint 1 broken into authentication, meeting CRUD, and the live transcript pipeline.",
    points: ["Sprint 1 breakdown", "Speech recognition browser support"],
    decisions: [],
    topics: ["Sprint planning", "Authentication"],
    actions: [["Implement JWT authentication", "Suresh", "High", "Completed"], ["Build meeting creation form", "Akshaya", "Medium", "Completed"]] },
  { daysAgo: 14, title: "Sprint Review — Week 1", type: "Review", people: ["Akshaya", "Suresh", "Priya"],
    summary: "Demoed working authentication and meeting creation. Live transcription works in Chrome; unsupported-browser fallback still needed.",
    points: ["Sprint 1 demo", "Browser support gaps"],
    decisions: ["Sprint 2 focuses on meeting analysis and action item review"],
    topics: ["Sprint review", "Speech recognition"],
    actions: [["Add unsupported-browser fallback", "Suresh", "Medium", "In Progress"]] },
  { daysAgo: 10, title: "Deployment Review", type: "Review", people: ["Suresh", "Priya"],
    summary: "Reviewed deployment options and settled on Vercel for the frontend and Render for the backend.",
    points: ["Hosting comparison", "Environment variables"],
    decisions: ["Frontend on Vercel, backend on Render, database on MongoDB Atlas"],
    topics: ["Deployment", "Infrastructure"],
    actions: [["Write deployment documentation", "Priya", "Medium", "Pending"], ["Set production environment variables", "Suresh", "High", "Pending"]] },
  { daysAgo: 6, title: "Sprint Review — Week 2", type: "Review", people: ["Akshaya", "Suresh", "Priya"],
    summary: "Demoed dashboard analytics and action item tracking. On track for the CAT presentation; remaining work is final testing.",
    points: ["Sprint 2 demo", "CAT readiness"],
    decisions: ["Code freeze two days before the presentation"],
    topics: ["Sprint review", "CAT presentation"],
    actions: [["Run full end-to-end test pass", "Priya", "High", "Pending"], ["Prepare viva talking points", "Akshaya", "Medium", "Pending"]] },
  { daysAgo: 2, title: "Daily Standup", type: "Standup", people: ["Akshaya", "Suresh"],
    summary: "Quick status check — authentication, meeting flow, and analysis are stable.",
    points: ["Daily status check"],
    decisions: [],
    topics: ["Standup"],
    actions: [["Finish notification system", "Suresh", "Medium", "Pending"]] },
];

let meetingCount = 0, actionCount = 0;

specs.forEach((spec) => {
  const meetingDoc = {
    code: code(), title: spec.title, meetingType: spec.type, mode: "individual",
    organizer: organizer._id, participants: spec.people, agenda: "",
    transcript: [], topics: spec.topics, discussionPoints: spec.points, decisions: spec.decisions,
    importantDates: [], actionItemsSnapshot: [], status: "Completed", duration: (20 + Math.floor(Math.random()*25)) + " min",
    aiSummary: spec.summary, date: daysAgo(spec.daysAgo), isDemo: true,
    createdAt: daysAgo(spec.daysAgo), updatedAt: daysAgo(spec.daysAgo),
  };
  const result = db.meetings.insertOne(meetingDoc);
  meetingCount++;

  spec.actions.forEach(([title, assignedTo, priority, status]) => {
    db.actionitems.insertOne({
      title, assignedTo, priority, status,
      dueDate: ["Friday", "Wednesday", "Next week", "Monday"][Math.floor(Math.random()*4)],
      meeting: result.insertedId, createdBy: organizer._id, comments: [],
      createdAt: daysAgo(spec.daysAgo), updatedAt: daysAgo(spec.daysAgo),
    });
    actionCount++;
  });
});

// One meeting left LIVE right now, so there's always something to open in the Live Meeting room.
db.meetings.insertOne({
  code: code(), title: "Weekly Team Sync", meetingType: "Standup", mode: "individual",
  organizer: organizer._id, participants: ["Akshaya", "Suresh", "Priya"], agenda: "Quick round-up.",
  transcript: [], topics: [], discussionPoints: [], decisions: [], importantDates: [], actionItemsSnapshot: [],
  status: "Live", date: new Date(), isDemo: true, createdAt: new Date(), updatedAt: new Date(),
});
meetingCount++;

print(`Seeded ${meetingCount} meetings and ${actionCount} action items.`);
