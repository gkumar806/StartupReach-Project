# 🚀 StartupReach

# StartupReach

### Discover Founders. Build Connections. Create Opportunities.

**StartupReach** is an AI-powered founder discovery and personalized outreach platform designed to connect people with founders across India's startup ecosystem.

The platform simplifies the process of discovering startups, finding relevant founder information, and creating personalized outreach messages using AI.

---

### What StartupReach Offers

- **Founder Discovery:** Discover startup founders and explore their professional backgrounds.
- **Smart Search:** Find relevant founders based on specific criteria.
- **AI-Powered Outreach:** Generate personalized messages using Google Gemini.
- **Founder Insights:** Access structured information about founders and their startups.
- **Data Management:** Organize and manage founder information efficiently.

### Built With

- **Frontend:** React.js
- **Backend:** Node.js, Express.js
- **Database:** MongoDB
- **AI Integration:** Google Gemini API

---

### Project Vision

To make founder discovery and professional networking easier, smarter, and more accessible by combining startup data with AI-powered personalization.

---

*Discover the right founders. Start meaningful conversations. Create new opportunities.*

---

## 💡 The Problem

Finding the right startup founder to connect with is harder than it should be.

Students, developers, and early-career professionals often struggle with:

- Finding relevant founders and emerging Indian startups.
- Identifying founders whose interests align with their skills.
- Writing personalized outreach emails instead of generic messages.
- Keeping track of applications, conversations, and follow-ups.
- Managing resumes and professional information across opportunities.

**StartupReach bridges this gap using AI-powered founder discovery, semantic matching, and personalized cold-email generation.**

## ✨ What is StartupReach?

StartupReach is a full-stack AI networking platform that helps candidates discover relevant Indian startup founders and initiate meaningful professional conversations.

Instead of manually searching hundreds of companies and writing repetitive emails, users can:

1. Create a professional profile or upload their resume.
2. Extract and review their professional information using Gemini AI.
3. Discover founders based on semantic profile similarity.
4. Understand why a particular founder matches their background.
5. Generate personalized cold emails using AI.
6. Edit and review messages before sending.
7. Track outreach activity through an interactive pipeline.

**The goal:** Make professional networking smarter, more personalized, and more accessible.

---

## 🌟 Key Features

### 1. 🔐 Dual-Role Authentication

A complete authentication system with separate experiences for two types of users.

- **Client:** Candidates, students, developers, and aspiring builders.
- **Founder:** Startup founders who want to manage their startup profiles and respond to inquiries.

Features:

- Email and password authentication.
- Password hashing using Node.js crypto scrypt.
- Signed JWT authentication.
- HTTP-only authentication cookies.
- Role-based access control.
- Independent user workspaces.
- Persistent user sessions and data.

### 2. 📄 AI-Powered Resume Intelligence

Upload your resume and let Gemini AI help structure your professional background.

Supported formats:

- PDF
- DOCX

Capabilities:

- Automatic resume text extraction.
- Structured professional fact extraction.
- Skills, education, and experience identification.
- Resume version history.
- Upload and manage multiple resume versions.
- Download, activate, or delete previous versions.
- Editable professional profile information.

Users retain control over their extracted information and can review their profile details.

### 3. 🧠 Semantic Founder Discovery

Find founders based on relevance rather than relying only on keyword searches.

Powered by Google's Gemini Embedding API.

**How it works:**

- Convert candidate profile information into semantic embeddings.
- Generate embeddings for founder profiles.
- Calculate cosine similarity between profiles.
- Cache embeddings on the server to reduce unnecessary API calls.
- Rank founders according to semantic relevance.

\<details>
\<summary>\<strong>Technical details: Semantic matching\</strong>\</summary>

The system uses:

- Model: `gemini-embedding-001`
- Embedding dimensions: 768
- Similarity: Cosine similarity
- Caching: Server-side embedding cache

Cosine similarity:

[
\text{Similarity}(A,B)=
\frac{A\cdot B}{|A||B|}
]

The resulting similarity score helps identify founders whose professional backgrounds and startup interests are relevant to a candidate.

\</details>

### 4. ✉️ AI-Powered Personalized Cold Emails

Generate context-aware outreach emails instead of sending generic templates.

Google Gemini analyzes the available professional context and generates editable email drafts.

**Available writing tones:**

| Tone         | Purpose                       |
| ------------ | ----------------------------- |
| Natural      | Human-like and conversational |
| Curious      | Interest-driven communication |
| Friendly     | Warm and approachable         |
| Professional | Formal business communication |
| Confident    | Direct and persuasive         |

Additional capabilities:

- Personalized subject lines.
- Context-aware email generation.
- Editable email content.
- Confirmation before sending.
- Toast notifications for important actions.

### 5. 👨‍💼 Founder Portal

A dedicated workspace for startup founders.

Founders can:

- Create and manage startup profiles.
- Update company information.
- Upload profile photographs.
- Publish startup listings.
- Receive client inquiries.
- View incoming conversations.
- Reply through email and in-app messaging.

Founder profile changes are synchronized with the startup directory.

### 6. 📊 Live Outreach Tracking

Manage networking activities through a real-time outreach management system.

**Seven-stage Kanban pipeline:**

- Drag-and-drop workflow.
- Real-time Server-Sent Events (SSE).
- Email send activity.
- Email open events.
- Founder reply notifications.
- In-app conversation tracking.
- Outbox and conversation management.

The event stream uses:

`/api/events/stream`

The application also supports portal-based read tracking. Email open tracking is indicative and may be affected by email-client privacy features.

### 7. 🎨 Modern User Experience

Designed to provide a polished, productivity-focused workspace.

- Responsive React interface.
- Synchronized Light and Dark themes.
- Interactive sidebar.
- Founder discovery workspace.
- Professional profile dashboard.
- Resume management interface.
- Outreach Kanban board.
- Toast notifications.
- Optimized initial data loading.

---

## 🏗️ System Architecture

StartupReach follows a modular MERN architecture with Gemini AI services integrated into the backend.

### High-Level Architecture

```mermaid
flowchart TD
    U["👤 User"] --> FE["React Frontend"]
    FE --> API["Node.js + Express API"]

    API --> AUTH["Authentication & Authorization"]
    API --> DB[("MongoDB Atlas")]
    API --> BOOT["Bootstrap API"]
    
    API --> RES["Resume Processing"]
    RES --> PDF["PDF / DOCX Extraction"]
    PDF --> GEM["Google Gemini API"]
    
    API --> EMB["Semantic Matching"]
    EMB --> CACHE["Embedding Cache"]
    EMB --> GEM
    
    API --> EMAIL["Email Generation"]
    EMAIL --> GEM
    
    API --> SMTP["SMTP Email Service"]
    API --> SSE["SSE Event Stream"]
    
    API --> FOUNDER["Founder Portal"]
    API --> OUTBOX["Outreach & Outbox"]
    
    FOUNDER --> DB
    OUTBOX --> DB
    AUTH --> DB
    SSE --> FE
```

### Application Workflow

```mermaid
flowchart TD
    A["Create Account / Login"] --> B["Complete Profile or Upload Resume"]
    B --> C["Extract Resume Information"]
    C --> D["Review Professional Details"]
    D --> E["Discover Indian Startup Founders"]
    E --> F["Semantic Similarity Ranking"]
    F --> G["Explore Founder Profiles"]
    G --> H["Generate Personalized Email"]
    H --> I["Edit and Review Draft"]
    I --> J["Approve Outreach"]
    J --> K["Send Email"]
    K --> L["Track Outreach Activity"]
    L --> M["Manage Replies and Conversations"]
```

### Core Backend Modules

| Module            | Responsibility                                 |
| ----------------- | ---------------------------------------------- |
| Authentication    | Registration, login, sessions, role management |
| User Profile      | Candidate and founder profiles                 |
| Resume Store      | Upload, extraction, version management         |
| AI Service        | Gemini integration and failover                |
| Embedding Service | Semantic matching and caching                  |
| Founder Directory | Startup and founder discovery                  |
| Email Service     | Personalized drafts and SMTP                   |
| Outreach Manager  | Kanban, outbox, and conversation tracking      |
| Event Service     | Real-time SSE updates                          |

---

## 🛠️ Technology Stack

### Frontend

| Technology         | Purpose              |
| ------------------ | -------------------- |
| React.js           | Component-based UI   |
| JavaScript         | Application logic    |
| CSS / UI styling   | Responsive interface |
| React Toastify     | Notifications        |
| Server-Sent Events | Live updates         |

### Backend

| Technology               | Purpose                   |
| ------------------------ | ------------------------- |
| Node.js                  | Runtime                   |
| Express.js               | REST API                  |
| MongoDB Atlas            | Persistent database       |
| JWT                      | Authentication            |
| Crypto Scrypt            | Password hashing          |
| Multer / Upload handling | File uploads              |
| Nodemailer / SMTP        | Email delivery            |
| Compression              | Gzip response compression |

### Artificial Intelligence

| Technology        | Purpose                                   |
| ----------------- | ----------------------------------------- |
| Google Gemini API | Resume understanding and email generation |
| Gemini Embedding  | Semantic founder matching                 |
| PDF Parse         | PDF text extraction                       |
| Mammoth           | DOCX text extraction                      |

### Testing and Infrastructure

- Vitest – Automated testing.
- Vite – Frontend development and production builds.
- MongoDB Atlas – Cloud database.
- SSE – Real-time communication.
- Node.js environment variables – Configuration and secrets.

---

## ⚡ Gemini AI Integration & Automatic Failover

StartupReach uses Google's Gemini API for multiple AI-powered workflows.

### Primary model configuration

`gemini-3.5-flash-lite`

### Configured fallback models

1. `gemini-3.5-flash`
2. `gemini-3.6-flash`
3. `gemini-3.1-flash-lite`

The application implements automatic failover for supported API errors, including:

- HTTP 503 – Service unavailable.
- HTTP 429 – Rate limit exceeded.
- Request timeouts.

This improves resilience when the configured model is temporarily unavailable or rate-limited.

\<details> \<summary>\<strong>Example AI service configuration\</strong>\</summary>

```env
GEMINI_API_KEY=your_gemini_api_key

GEMINI_MODEL=gemini-3.5-flash-lite

GEMINI_FALLBACK_MODELS=gemini-3.5-flash,gemini-3.6-flash,gemini-3.1-flash-lite
```

Model availability and API access depend on the Google Gemini API configuration.

\</details>

---

## 📁 Project Structure

```text
StartupReach/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── context/
│   │   └── assets/
│   ├── index.html
│   └── package.json
│
├── server/
│   ├── routes/
│   ├── controllers/
│   ├── models/
│   ├── middleware/
│   ├── services/
│   ├── utils/
│   └── founders.json
│
├── .env.example
├── package.json
└── README.md
```

*Directory names above illustrate the logical organization; adapt them to the actual repository structure.*

---

## 🚀 Getting Started

Follow these instructions to run StartupReach locally.

### Prerequisites

Make sure you have:

- Node.js 18 or later.
- npm.
- MongoDB Atlas account or MongoDB connection URI.
- Google Gemini API key.
- SMTP credentials for email functionality.

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd StartupReach
```

### 2. Install Dependencies

```bash
npm install

npm --prefix client install
```

### 3. Build the Frontend

```bash
npm run build
```

### 4. Configure Environment Variables

Create a `.env` file in the project root.

```env
# Gemini AI
GEMINI_API_KEY=your_actual_key
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODELS=gemini-3.5-flash,gemini-3.6-flash,gemini-3.1-flash-lite

# MongoDB
MONGODB_URI=mongodb+srv://your_connection_string
MONGODB_DATABASE=startupreach

# Authentication
JWT_SECRET=your_long_random_secret

# Server
PORT=3000
CORS_ORIGIN=http://localhost:3000

# SMTP Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM=your_email@gmail.com
```

**Important:** Never commit `.env` or expose API keys, database credentials, JWT secrets, or SMTP passwords.

### 5. Seed the Startup Dataset

```bash
npm run seed
```

### 6. Start the Application

```bash
npm start
```

Open your browser:

[**http://localhost:3000**](http://localhost:3000)

### Development Mode

Run frontend and backend independently:

```bash
npm run dev:server
```

```bash
npm run dev:client
```

---

## 🧪 Testing

StartupReach includes automated tests for important application workflows.

Run the test suite:

```bash
npm test
```

### Test Coverage

| Test Area       | Coverage                      |
| --------------- | ----------------------------- |
| Authentication  | Registration and login        |
| API             | Backend endpoint behavior     |
| Founder Replies | Reply workflows               |
| SSE Tracking    | Real-time event functionality |
| Resume Store    | Resume version management     |
| Image Upload    | Profile image handling        |
| Gemini Failover | AI fallback behavior          |

---

## 🔒 Security & Responsible AI

StartupReach is designed around user control, data security, and responsible AI-assisted communication.

- Passwords are hashed before storage.
- Authentication uses signed JWT cookies with HTTP-only settings.
- Role-based authorization separates client and founder workspaces.
- User-specific resources require ownership validation.
- Sensitive credentials are stored in environment variables.
- AI-generated emails remain editable before approval.
- Users should verify extracted resume information.
- Founder information should be sourced from legitimate public sources.
- AI must not invent achievements, professional relationships, or contact information.

**Hackathon evaluation safety:** Send demonstration emails only to your own verified test address. Enforce this restriction on the server, not just in the interface. Do not contact real founders during assignment evaluation.

---

## 🎯 What Makes StartupReach Different?

| Traditional Networking         | StartupReach                      |
| ------------------------------ | --------------------------------- |
| Manual founder searching       | AI-assisted discovery             |
| Keyword-based searching        | Semantic profile matching         |
| Generic email templates        | Context-aware personalized drafts |
| Repeated resume uploads        | Centralized resume history        |
| Manual follow-up tracking      | Interactive Kanban pipeline       |
| Separate founder communication | Integrated founder portal         |

The central idea is simple:

**Don't just find startup founders. Find the founders who are relevant to your professional journey.**

---

## 🔮 Future Enhancements

Potential directions for expanding StartupReach:

- Hybrid semantic and keyword-based founder search.
- Explainable match scores with source-linked evidence.
- Larger verified Indian startup dataset.
- Advanced founder and startup filtering.
- AI-powered follow-up recommendations.
- Better email deliverability and bounce reporting.
- Analytics dashboard for outreach performance.
- Background workers for resume processing and AI tasks.
- Stronger data provenance and privacy controls.
- Improved admin dashboard for startup data management.

---

## 🏆 Built For Hackathons

StartupReach demonstrates how full-stack development, generative AI, semantic search, and real-time communication can be combined to solve a practical networking problem.

**Core Innovation:**

- Gemini-powered resume intelligence.
- Semantic founder discovery using embeddings.
- Personalized AI-generated cold outreach.
- Dual-role networking ecosystem.
- Real-time outreach management.

---

## 👨‍💻 Author

**Abhishek Kumar**

B.Tech Computer Science & Engineering

Interested in Full-Stack Development, Generative AI, and AI-powered applications.

\<p align="left">
&#x20; \<a href="[https://github.com/Abhishek526-star](https://github.com/Abhishek526-star)">GitHub Profile\</a>
\</p>

---

\<p align="center">
&#x20; \<strong>StartupReach 🚀\</strong>
&#x20; \<br/>
&#x20; \<i>Turning professional profiles into meaningful startup connections.\</i>
\</p>
