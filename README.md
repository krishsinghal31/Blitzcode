# ⚡ BlitzCode
> **An Enterprise-Grade, High-Performance Competitive Programming & DSA Practice Platform**

BlitzCode is a premium, full-stack, sandboxed development and practice environment built for developers who demand high-fidelity algorithmic training. Modeled with a modern, glassmorphic dark aesthetic, BlitzCode combines high-speed caching, automated LLM-driven edge-case generation, sandboxed multi-language execution, and source-archiving structures into a cohesive development platform.

---

## 🚀 Architecture & Core Engine Highlights

### 1. Sandboxed Execution Engine (Powered by Piston)
User submissions are compiled and executed in fully isolated environments.
* **On-Demand Compilation**: Instant compilation for **C++**, **Java**, **Python**, and **JavaScript** via custom Piston API containers.
* **Automatic Driver Wrappers**: Transparently injects underlying standard I/O driver wrapper logic for DSA problems, allowing users to focus purely on the core `Solution` class without managing raw standard inputs.
* **Resilient Compilation Pipelines**: Standardizes and captures runtime boundaries, memory, elapsed telemetry, compilation logs, standard errors, and stdout.

### 2. Automated 100 Test-Case Synthesis & Edge Ingestion
BlitzCode completely automates problem seeding and rigorous testcase creation:
1. **Lazy Generation Trigger**: When a user opens a problem, the backend checks if a complete set of at least 100 test cases is present. If the database has fewer than 100 cases, it automatically schedules a background task to compile the missing set of 100 edge-case inputs.
2. **Expert Context Synthesis**: Upon adding a challenge, BlitzCode formats the problem requirements and a verified reference solution.
3. **LLM Edge-Case Synthesis**: A targeted LLM prompt generates **exactly 100 unique input cases** covering extreme value ranges, boundary sizes, sorting states, negative constraints, and sparse distributions.
4. **Deterministic Golden Dataset**: To prevent hallucinations, the backend executes the generated inputs against the reference solution inside the sandboxed Piston engine. Correct outputs are paired with their inputs and permanently stored as the golden testcase dataset in PostgreSQL.


### 3. High-Ratio Source Archiving (Cloudinary Raw Binaries)
To ensure optimal storage footprint and compliance:
* Source code is dynamically compressed on-the-fly using native Node.js **zlib (gzip)** compression.
* The compressed binary buffer is base64 data-URI encoded and archived as a `raw` resource in **Cloudinary**.
* This approach reduces data storage payloads by **over 80%**, serving direct secure download URLs (`.gz`) for submission history without polluting the main database indexes.

### 4. Advanced Performance Caching & Diagnostic Telemetry
* **Redis Cache Layer**: Problem indices, search matrices, and user stats are cached with strict time-to-live policies. Under-the-hood API responses achieve sub-millisecond retrieval.
* **Self-Healing Connection States**: Falls back gracefully to direct PostgreSQL queries in the event of temporary cache server offline states.
* **Granular Trace Diagnostics**: Every asynchronous request, sandbox query, and database connection is thoroughly wrapped in catch blocks mapping execution contexts, database state, and parameters directly to logs.

---

## 🗺️ Architectural Workflow

```
graph TD
    Client([React SPA Client]) -->|1. Submit Solution| Express[Express API Server]
    Express -->|2. Compress Code & Archiving| Cloudinary[(Cloudinary Raw Gzip Storage)]
    Express -->|3. Fetch Golden Test Cases| Postgres[(PostgreSQL Database)]
    Express -->|4. Execute Solution in Parallel| Sandbox[Piston Sandbox Clusters]
    Sandbox -->|5. Return Telemetry & Stderr/Stdout| Express
    Express -->|6. Profile Stats Invalidation| Redis[(Redis Cache Layer)]
    Express -->|7. Return Structured Run Report| Client
```

---

## 📁 System Topology & Codebase Layout

```text
Blitzcode/
├── README.md               # Principal Documentation
├── backend/                # RESTful Express Server & Orchestrator
│   ├── server.js           # Server application bootstrap & middleware bindings
│   ├── db.js               # Postgres connections & self-healing DDL initialization
│   ├── redis.js            # Redis client & safe caching abstractions
│   ├── controllers/        # Logical flow control (Auth, Problems, Submissions)
│   ├── middleware/         # Security validation & JWT context mapping
│   ├── routes/             # Express routing pipelines
│   └── services/           # External service connectors (Cloudinary, Piston, OpenAI/Gemini)
└── frontend/               # React + Vite Single Page Application (SPA)
    ├── tailwind.config.js  # Glassmorphic color systems & animation presets
    ├── index.html          # HTML Entrypoint
    └── src/
        ├── index.css       # Core typography, glassmorphism layers, and custom scrollbars
        ├── main.jsx        # SPA initialization bootstrap
        ├── App.jsx         # Client-side router layout
        ├── context/        # Application-wide React Context (Auth State)
        ├── components/     # UI components (Monaco Editor, Sidebar, Navbar, Console Pane)
        └── pages/          # Full page views (Landing, Library, Detail, Dashboard)
```

---

## 🛠️ Local Development & Quick Start

### System Prerequisites
Verify the following applications are locally running on your host system:
* **Node.js** (LTS version `18.x` or higher)
* **PostgreSQL** (Active on port `5432` with a database named `blitzcode`)
* **Redis Server** (Active on port `6379`)

---

### Step 1: Set Up & Boot the Backend Server

1. Enter the `backend` workspace:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` configuration file inside the `backend` directory using the variables below:
   ```env
   PORT=5000
   DATABASE_URL=postgresql://postgres:<your-password>@localhost:5432/blitzcode
   REDIS_URL=redis://localhost:6379
   JWT_SECRET=generate_a_cryptographically_secure_token_here
   SUPERADMIN_EMAIL=superadmin@blitzcode.com
   SUPERADMIN_PASSWORD=your_secure_superadmin_password
   SUPERADMIN_USERNAME=superadmin
   ADMIN_SECRET_KEY=your_admin_registration_secret
   OPENAI_API_KEY=your_openai_api_key_goes_here
   PISTON_API_URL=https://emkc.org/api/v2/piston
   CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
   CLOUDINARY_API_KEY=your_cloudinary_api_key
   CLOUDINARY_API_SECRET=your_cloudinary_api_secret
   ```
4. Start the backend development server:
   ```bash
   npm run dev
   ```
   > [!NOTE]
   > On initial start, BlitzCode's backend will automatically run self-healing SQL bootstrap migrations, creating all tables and relational keys.

---

### Step 2: Set Up & Run the Frontend Client

1. Navigate to the `frontend` workspace:
   ```bash
   cd ../frontend
   ```
2. Install dependency packages:
   ```bash
   npm install
   ```
3. Add a `.env` configuration file in the `frontend` folder:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
4. Launch the Vite developer server:
   ```bash
   npm run dev
   ```
5. Open your local web browser to `http://localhost:5173`.

---

## 🔌 API Endpoint Blueprint

### 🔒 Authentication System (`/api/auth`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new user profile on the platform. | None |
| `POST` | `/api/auth/login` | Authenticate details and receive a JWT Bearer Token. | None |
| `GET` | `/api/auth/me` | Retrieve authenticated user profile metadata. | JWT Header |

### 📚 Problems Repository (`/api/problems`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/problems` | Retrieves a cached list of all DSA and CP questions. | JWT Header |
| `GET` | `/api/problems/:id` | Fetch complete details, samples, and statistics of a problem. | JWT Header |
| `POST` | `/api/problems` | Create a new challenge, trigger LLM testcase generation. | Admin JWT |

### 🚀 Submission & Compiling Pipelines (`/api/submissions`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/submissions/submit` | Compile code, run sandboxed execution, audit all 100 testcases. | JWT Header |
| `GET` | `/api/submissions/problem/:id` | Retrieve user submissions history logs and code archive URLs. | JWT Header |

---

## 🎨 Aesthetic Design Principles
BlitzCode strictly adheres to **vibrant minimalist glassmorphism**:
* **Color Palette**: Dark modes built around customized dynamic HSL colors (Curated surfaces, rich indigo primary accents, and active success/error states).
* **Typography**: Clean modern typefaces loaded from Google Fonts (Outfit, Outfit-Mono, Inter) instead of default browser fallbacks.
* **Micro-Animations**: Custom CSS animation presets for spinner loops, modal entries, fade-ins, and button expansions to provide immediate feedback.
* **Zero Placeholders**: Structured side-by-side output terminals and fully rendered problem examples ensure a premium experience.
