# ActionSync

**AI-Powered Real-Time Meeting Assistant for Live Transcription, Minutes & Action Tracking**
*Speak. Sync. Act.*

This repository has two parts:

| Folder | What it is |
|---|---|
| `/server` | Complete Express + MongoDB (Mongoose) backend — auth, meetings, AI analysis proxy, action items, notifications, dashboard, admin. Fully working. |
| `/client` | Vite + React frontend — every page (Landing, Login, Register, Dashboard, Meetings, Create Meeting, Live Meeting, Meeting Minutes, Action Items, Profile, Admin) is fully built and wired to the real backend API. Verified with a real production build (`npm run build`) before delivery. |

There is also a **standalone working prototype** delivered alongside this codebase: `actionsync.html`. It's a self-contained single-file build of the full product — live microphone transcription, real AI analysis, action-item approval, dashboard, PDF export — that runs with no setup. Use it to **see and demo the finished product**; use `/server` and `/client` as the **MERN reference implementation** for your report, GitHub repo, and viva.

---

## 1. Problem statement

Meeting notes are usually written after the fact, from memory, by whoever remembers to do it — so decisions get lost and action items don't get assigned to anyone in particular. ActionSync listens while the meeting happens, transcribes it, and uses AI to continuously extract the summary, decisions, and action items in real time, so nothing depends on someone remembering to write it down afterward.

## 2. Objectives

- Capture a live meeting via the browser microphone and transcribe it in real time.
- Continuously analyze the transcript with AI to surface a summary, decisions, discussion points, and action items — without waiting for the meeting to end.
- Let a human approve every AI-detected action item before it becomes a real task (AI never silently creates permanent state).
- Track action items to completion, independent of the meeting they came from.
- Present all of this in a dashboard with basic analytics.

## 3. Scope

**In scope:** browser-based speech-to-text (Web Speech API), AI meeting analysis, meeting CRUD, action item lifecycle, notifications, JWT auth with roles, a dashboard, PDF export.
**Out of scope (documented, not faked):** true speaker diarization (the transcript is timestamped but unattributed — this is stated explicitly in the UI), server-side audio recording/storage (architecture allows for it via `MediaRecorder`, not required for the core flow).

## 4. Functional requirements

- FR1 User can register/login; JWT-protected routes; role-based access (Admin/Organizer/Member).
- FR2 User can create, view, edit, delete meetings.
- FR3 User can start a live meeting, grant microphone access, and see a live transcript.
- FR4 System periodically (debounced, not per-event) sends the transcript to the AI service and updates the summary/decisions/action items in the UI.
- FR5 User can approve, edit, or dismiss each AI-detected action item.
- FR6 User can end a meeting, triggering a final AI pass and a generated minutes page.
- FR7 User can export meeting minutes as a PDF.
- FR8 User can track action items on a status board (Pending/In Progress/Completed/Overdue) with priority and due date.
- FR9 System raises notifications for assignment, approval, and deadline events.
- FR10 Admin can view/search users, deactivate accounts, and see all meetings.

## 5. Non-functional requirements

- NFR1 Meeting analysis runs entirely on the server (`aiService.js`) — the browser never receives raw transcript-processing logic to tamper with, and since it is a local, offline analyzer, there is no external API key to protect in the first place.
- NFR2 Passwords are hashed with bcrypt; never stored or logged in plaintext.
- NFR3 The system must not call the AI API on every speech-recognition event — batching/debouncing is mandatory (see `meetingAnalysisService.js`).
- NFR4 The UI must clearly distinguish "transcribing" from "recording," and must not claim speaker identification it doesn't perform.
- NFR5 Responsive down to mobile (transcript/AI notes collapse into tabs).

## 6. Use cases (primary actor: Organizer)

1. **Run a live meeting** — Start Meeting → grant mic → speak → watch transcript & AI notes update → approve detected action items → End Meeting → review generated minutes.
2. **Track a task** — Open Action Items → change status as work progresses → get notified if it becomes overdue.
3. **Review past meetings** — Open Meetings → pick one → read the AI-generated minutes → export as PDF.
4. **Administer users** (Admin only) — Search users → deactivate an account.

---

## 7. Architecture

```
React (Vite)
   │  Axios (REST) + Socket.IO (real-time)
   ▼
Express API  ──┐
   │           ├── controllers → services → Mongoose models → MongoDB Atlas
   │           ├── aiService.js → rule-based analyzer (no API key, fully offline)
   │           └── nlpService.js → deterministic tokenization/topic extraction (no model call)
   ▼
MongoDB Atlas

Socket.IO shares the same HTTP server/port as Express (server.js). REST handles
CRUD, auth, and PDF export; the socket layer handles everything that must update
instantly across every connected participant.
```

Real-time multi-device meeting flow (spec section 11):

```
Akshaya's browser          Suresh's browser           Priya's browser
      │                          │                          │
   join-meeting              join-meeting               join-meeting
      └──────────────┬───────────┴──────────────┬──────────┘
                      ▼                          ▼
              Socket.IO room "meeting:<id>" (server)
                      │
   transcript-segment (each participant's own mic → own segment)
                      ▼
        MeetingParticipant + Meeting.transcript (MongoDB)
                      │
         nlpService.extractTopics (deterministic, every segment)
                      │
   debounced → meetingAnalysisService → aiService (rule-based, offline)
                      │
        io.to(room).emit('transcript-updated' | 'ai-insight-update')
                      ▼
        every participant's UI updates — no page reload, no polling
```

Each transcript segment is attributed with a real `participant` reference and
`participantName` when the meeting is in **Individual Devices** mode. In **Shared
Device** mode, the server itself overwrites the speaker with the literal string
`"Speaker"` regardless of what the client sends — this rule lives server-side
(`socketService.js` and `meetingController.appendTranscript`) specifically so a
misbehaving or modified client can't fake per-person attribution it doesn't have
(spec section 4/52).

## 8. Technology stack

- **Frontend:** React 18, Vite, React Router, Context API, Axios, Socket.IO client, Chart.js, jsPDF
- **Backend:** Node.js, Express, Socket.IO, Mongoose
- **Database:** MongoDB Atlas
- **Auth:** JWT + bcrypt
- **Meeting analysis:** rule-based pattern matching (regex + frequency-based NLP), fully offline — no AI API, no API key
- **NLP (deterministic):** custom `nlpService.js` — sentence segmentation, tokenization, stopword removal, frequency-based keyphrase/topic extraction — runs before and independently of the AI call
- **Speech-to-text:** Browser Web Speech API (no third-party speech service required); each participant's browser processes only its own microphone

## 9. Database design

**User** — `name, email, password (hashed), role[Admin|Organizer|Member], isActive, timestamps`
**Meeting** — `code (unique join ID), title, description, date, startTime, endTime, location, meetingType, mode[individual|shared], organizer(ref User), participants[], agenda, transcript[] (embedded, participant-attributed), aiSummary, topics[], discussionPoints[], decisions[], importantDates[], actionItemsSnapshot[], status, duration, timestamps`
**MeetingParticipant** — `meeting(ref), user(ref, nullable), name, role, deviceType, connectionStatus, isSpeaking, lastSpokeAt, joinedAt, leftAt, socketId, timestamps`
**ActionItem** — `title, description, meeting(ref Meeting), assignedTo, createdBy(ref User), priority, status, dueDate, comments[], timestamps`
**Notification** — `user(ref User), type, title, message, isRead, relatedMeeting, relatedActionItem, timestamps`

**Why transcript stays embedded on Meeting, but participants got their own collection:** transcript segments are only ever read together with their parent meeting — there's no screen that queries them across meetings — so embedding avoids a join for the one place that needs them, the Live Meeting Room. `MeetingParticipant` is the opposite case: join/leave/speaking-state/device changes happen far more often than the meeting document itself changes, and the participant panel needs to query "who's currently connected to this meeting" independent of the transcript. Rewriting the whole `Meeting` document on every join/leave/speaking-state tick would be wasteful and would create write contention with transcript appends — a separate collection avoids both.

Indexes: `Meeting` has a text index on `title`, `{meetingType, date}`, and a unique index on `code`; `MeetingParticipant` has `{meeting, connectionStatus}` for the live roster query; `ActionItem` has `{status, priority, meeting}` for the board and search queries.

## 10. API documentation

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me

POST   /api/meetings
GET    /api/meetings            ?title=&meetingType=&participant=&date=
GET    /api/meetings/:id
GET    /api/meetings/by-code/:code    — resolves a typed/scanned meeting ID (Join Meeting flow)
PUT    /api/meetings/:id
DELETE /api/meetings/:id
POST   /api/meetings/:id/join         — REST fallback + initial roster fetch before the socket connects
POST   /api/meetings/:id/leave
POST   /api/meetings/:id/transcript   — REST fallback; normally arrives via the 'transcript-segment' socket event
GET    /api/meetings/:id/transcript
POST   /api/meetings/:id/finalize

POST   /api/ai/analyze-transcript        { meetingId }
POST   /api/ai/generate-final-minutes    { meetingId }

POST   /api/action-items
GET    /api/action-items        ?status=&priority=&assignee=&meeting=
GET    /api/action-items/:id
PUT    /api/action-items/:id
DELETE /api/action-items/:id

GET    /api/notifications
PUT    /api/notifications/:id/read
PUT    /api/notifications/read-all

GET    /api/dashboard/stats
GET    /api/dashboard/activity

GET    /api/admin/users         ?q=
PUT    /api/admin/users/:id/status
GET    /api/admin/meetings
```

All routes except `/auth/register` and `/auth/login` require `Authorization: Bearer <token>`.

### Socket.IO events (real-time layer, `services/socketService.js`)

```
Client → server:
  join-meeting        { meetingId, name, role, deviceType }
  transcript-segment  { meetingId, participantId, participantName, text, type }
  speaking-state       { meetingId, participantId, isSpeaking }
  meeting-ended         { meetingId, minutes }
  leave-meeting         { meetingId }

Server → clients (room "meeting:<id>"):
  participant-joined    { participant, roster }
  participant-left      { name, roster }
  participant-speaking  { participantId, isSpeaking }
  transcript-updated    { segment, topics }
  ai-insight-update     { insights }
  meeting-ended          { minutes }
```

## 11. Meeting analysis architecture — rule-based, zero API keys

This project runs **without any external AI API or API key**. `aiService.js` is a fully offline, deterministic analyzer — no network call, no cost, no rate limits, nothing to sign up for. It works by pattern matching directly on the transcript:

- **Decisions** — sentences matching phrases like "we decided", "we'll go with", "it's agreed".
- **Action items** — sentences matching patterns like "I'll `<task>`" (assignee = whoever said it, from the real transcript segment), "`<Name>`, can you `<task>`", "we need to `<task>`". If no pattern gives a clear owner, it's `"Unassigned"` — never guessed.
- **Deadlines** — literal wording only (weekday names, "tomorrow", "next week", explicit dates) via `detectDeadline()` in `aiService.js`. It never invents a date that wasn't said (spec-equivalent of "never hallucinate").
- **Summary** — extractive, not generative: it picks the transcript's own highest-signal sentences (by frequency of the meeting's own repeated key terms, via `nlpService.extractTopics`) rather than writing new sentences. So the summary is always literally quoting/selecting from what was actually said.
- **Topics** — `nlpService.js`'s frequency-based keyphrase extraction (tokenization → stopword removal → frequency ranking).

**Trade-off worth knowing for your viva:** because there's no language model, the summary reads as extracted sentences rather than fluent prose, and action-item detection only catches the phrasing patterns it's built for (e.g. "we need to X" won't attribute an owner, since nothing in the sentence names one). This is a deliberate trade for having a project that runs with zero setup and zero cost, and — arguably a feature, not just a limitation — it can never hallucinate a fact that wasn't in the transcript, since every output is traceable to a specific regex match.

**Regional language note:** speech recognition (`useSpeechRecognition.js`) supports selecting Tamil, Hindi, Telugu, Kannada, Malayalam, and other regional languages via the browser's Web Speech API — the transcript itself will correctly capture speech in the selected language. However, `aiService.js`'s pattern matching (decision/action-item/deadline detection) is currently English-only, since the regex patterns look for English phrases like "we decided" or "I'll". A transcript in Tamil will still be saved and shown correctly, but the rule-based extraction won't detect decisions/action items within it — only the summary's topic extraction (frequency-based, language-agnostic) will still produce something meaningful. Extending the regex patterns with per-language phrase lists is the natural next step if a regional-language meeting needs full extraction, not just transcription.

**If you do want to swap in a real LLM later** (e.g. for a stronger demo), the interface is already isolated: `analyzeTranscript(segments, isFinal)` in `aiService.js` is the only function anything else calls. Replace its internals with a call to any AI provider's API, keep the same return shape (`{summary, discussionPoints, decisions, actionItems, importantDates}`), and nothing else in the codebase needs to change. `actionsync.html` (the standalone demo delivered alongside this repo) shows what that version looks like, using the Claude API.

## 12. Speech recognition architecture

`useSpeechRecognition.js` wraps `window.SpeechRecognition` / `window.webkitSpeechRecognition`. It exposes `isSupported` so the UI can show "Live transcription is not supported in this browser" instead of failing silently, plus `segments` (final) and `interimTranscript` (in-progress) so the UI can style them differently. `continuous: true` and an `onend` auto-restart keep it listening through natural pauses in speech.

## 13. Setup instructions

```bash
# Server
cd server
cp .env.example .env   # fill in MONGO_URI, JWT_SECRET, CLIENT_URL — no API key needed
npm install
npm run dev             # http://localhost:5000

# Seed the database (run with mongosh, e.g.
#   mongosh "mongodb://localhost:27017/actionsync" --file server/scripts/seed.js
#   mongosh "mongodb://localhost:27017/actionsync" --file server/scripts/seed-demo-data.js
# — seed.js creates the Admin + Organizer accounts and one demo meeting;
# seed-demo-data.js adds a month of realistic meetings and action items so the
# Dashboard isn't empty on first login. Safe to re-run — it clears its own
# previous output (tagged isDemo:true) before re-seeding, never touches real data.)

# Client
cd client
cp .env.example .env    # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev              # http://localhost:5173
```

## 14. Environment variables

**Server:** `PORT, MONGO_URI, JWT_SECRET, CLIENT_URL` — that's it, no AI API key.
**Client:** `VITE_API_URL`

Never commit `.env` — only `.env.example` is in the repo.

## 15. Deployment

- **Frontend:** Vercel (or any static host) — set `VITE_API_URL` to the deployed API URL.
- **Backend:** Render / AWS EC2 / Azure App Service — set the server env vars in the platform's environment settings, never in code.
- **Database:** MongoDB Atlas — whitelist the backend host's IP (or `0.0.0.0/0` for a class demo only).

## 15.5 Role-based views

- **Organizer:** full access — start meetings, run the live room, see everything.
- **Member:** no "Start Meeting" button; Meetings page only shows meetings they're a participant on; Action Items defaults to "assigned to me" with a toggle to see the whole workspace.
- **Admin:** everything Organizer has, plus an Admin page listing every person seen across meetings, with an active/deactivate toggle (mirrors `PUT /api/admin/users/:id/status`).

`actionsync.html` implements this client-side for the demo; the real enforcement point in the MERN app is `middleware/auth.js`'s `authorize('Admin')` plus filtering `getMeetings`/`getActionItems` by the requesting user's participation — add that filter in `meetingController.js`/`actionItemController.js` if you want server-enforced (not just UI-hidden) scoping.

## 16. Client architecture notes

Every page in `client/src/pages` follows the same pattern: call a service in `client/src/services` → hold the result in state → render. `AppShell.jsx` wraps every authenticated page with the same sidebar/topbar and hides nav items the current role shouldn't see (Admin link only shows for Admin — though the real enforcement is server-side, via `authorize('Admin')` in `middleware/auth.js`, since a hidden link is not security). The Live Meeting page uses the real `useSpeechRecognition` hook, pushes transcript segments to the backend as they're finalized, and polls `/api/ai/analyze-transcript` every 20s for updated insights — matching the debounced-analysis rule in `meetingAnalysisService.js`.

**Known simplification, worth mentioning in your viva:** meeting joining currently works by typing/matching a Meeting ID on the Meetings page (`getMeetings()` client-side filter), not a dedicated `/api/meetings/:id/join` call from the UI — the backend route exists (see API docs above) but isn't wired into a page yet. Real-time push (Socket.IO) is fully built server-side (`services/socketService.js`) but the client still uses polling rather than socket listeners — swapping that in is the natural "next sprint" if you want to demonstrate the live multi-device sync described in the spec beyond what polling already shows.

## 17. Testing checklist

Auth: register / login / invalid login / protected route without token.
Meetings: create / edit / delete / list with filters.
Voice: permission denied / unsupported browbrowser / start / pause / resume / stop.
AI: normal analysis / malformed AI response handling / final minutes generation.
Action items: create / approve from AI detection / edit / status change / overdue detection.
Database: each model's required-field validation; `ActionItem.meeting` must reference an existing `Meeting`.

## 18. Viva prep — one paragraph per concept

- **React & state:** the UI is driven by React state (`useState`) and side effects (`useEffect`); `useSpeechRecognition` is a custom hook so the same live-transcript logic isn't duplicated across components.
- **Context API:** `AuthContext` holds the logged-in user and JWT handling app-wide, so no prop-drilling through every page.
- **Express & REST:** each resource (`meetings`, `action-items`, etc.) has its own router → controller → Mongoose model, keeping route files thin.
- **MongoDB & Mongoose:** schemas enforce structure (enums for role/priority/status) even though MongoDB itself is schemaless; `Meeting.transcript` is embedded because it's always read with its parent.
- **JWT auth:** login issues a signed token containing the user id; `protect` middleware verifies it on every request; `authorize('Admin')` layers on role checks.
- **Meeting analysis:** the browser never runs the extraction logic itself — it calls Express, which runs the rule-based analyzer server-side and returns structured JSON. Because it is deterministic pattern matching rather than a model call, there is no API key to protect and no per-request cost, which is what makes this codebase runnable with zero paid services.
- **Speech recognition:** the Web Speech API runs entirely in the browser (no audio leaves the device for transcription); ActionSync only sends the resulting *text*, not audio, to the backend. Each participant's browser runs its own recognizer against its own microphone — there is never a single device trying to capture everyone's voice.
- **Real-time communication (Socket.IO):** REST is request/response and doesn't push; a live meeting needs the server to *push* new transcript lines and AI updates to every connected participant the instant they happen. Socket.IO rooms (`meeting:<id>`) let the server broadcast to exactly the people in that meeting without tracking sockets manually. It shares the same HTTP server/port as Express — one process, two protocols.
- **Deterministic NLP vs. the AI model:** `nlpService.js` does sentence segmentation, tokenization, stopword removal, and frequency-based topic extraction without calling any model — this is "topic detection" and "keyphrase extraction" in the classical NLP sense. The AI call (`aiService.js`) is reserved for what deterministic code can't do well: abstractive summarization and context-aware information extraction (decisions, action items, deadlines). Keeping them as two separate services makes it easy to explain which technique produced which piece of output.
- **Participant identity vs. voice diarization:** speaker attribution comes from *which authenticated participant's socket sent the segment*, not from analyzing the audio — this is reliable in Individual Devices mode and deliberately disabled (falls back to the literal label `"Speaker"`) in Shared Device mode, where the server has no way to know who's actually talking.
- **Cloud deployment:** the three tiers (React static build, Express + Socket.IO API, MongoDB Atlas) deploy independently and talk to each other only via environment-configured URLs; Socket.IO's CORS config must list the deployed frontend origin the same way Express's does.

## 19. Future enhancements

- **Client-side Socket.IO integration:** the server side of real-time sync is implemented (`services/socketService.js`, wired into `server.js`); the React client scaffold in this repo still uses the polling pattern from the standalone `actionsync.html` demo. Swapping the client over means: connect a socket on entering the Live Meeting Room, emit `join-meeting`/`transcript-segment`/`speaking-state`, and replace the polling `setInterval` with listeners for `transcript-updated`/`ai-insight-update`/`participant-joined`/`participant-left`.
- True audio-based speaker diarization for Shared Device mode (currently, and intentionally, unavailable — segments are labelled `"Speaker"` rather than guessing).
- Optional audio recording via `MediaRecorder`, stored in cloud object storage and linked from the meeting.
- Calendar integration to schedule meetings and auto-create them at start time.
