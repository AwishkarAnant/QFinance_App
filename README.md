# Hot Food Net Banking — APM/RUM Test Application

A full-stack, production-shaped Retail FinTech net-banking application built specifically as a **realistic workload generator for APM (Application Performance Monitoring) and RUM (Real User Monitoring) tools** — Dynatrace, New Relic, Datadog, Elastic APM, AppDynamics, Grafana/OpenTelemetry, etc.

It behaves like a real customer-facing bank: authentication, dashboards, fund transfers, beneficiaries, transaction history, FD/RD investments, credit cards, loans, profile management, notifications, and an admin panel — backed by a real PostgreSQL database with ~500 customers and thousands of seeded transactions. On top of that it ships a dedicated **APM Simulation API** and an in-app **Performance Lab** control panel to deliberately generate slow requests, CPU/memory/thread pressure, database stress, background job activity, and realistic error scenarios (4xx/5xx, exceptions, timeouts, circuit breakers) on demand.

This app is designed to run on **Linux via Docker** — no local toolchain required beyond Docker.

---

## 1. Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 (JavaScript, no TypeScript), Vite, Tailwind CSS, Axios, React Router, Recharts, lucide-react |
| Backend | Java 21, Spring Boot 3.3, Maven, Spring Security + JWT, Hibernate/JPA, Bean Validation, Lombok, Resilience4j, Spring Boot Actuator, springdoc-openapi (Swagger) |
| Database | PostgreSQL 16 |
| Logging | SLF4J + Logback, structured JSON output via `logstash-logback-encoder` |
| Monitoring | Spring Boot Actuator (`/actuator/*`), Micrometer + Prometheus exposition (`/actuator/prometheus`) |
| Deployment | Docker + Docker Compose (Postgres, backend `banking-app.jar`, nginx-served frontend) |

---

## 2. Prerequisites (Linux host)

- Docker Engine 24+ and the Docker Compose plugin (`docker compose version` should work)
- `curl` (used by `scripts/run.sh` for the health check)
- Ports **80**, **8080**, and **5432** free on the host

Nothing else needs to be installed locally — Java, Maven, Node, and npm all run *inside* the Docker build stages.

---

## 3. Quick start

```bash
git clone <this-repo-url> hot-food-banking   # or copy this directory to your Linux host
cd hot-food-banking

chmod +x scripts/*.sh        # if permissions were lost in transfer
./scripts/run.sh
```

`run.sh` builds and starts all three containers (`postgres`, `backend`, `frontend`) and waits for the backend health check. When it finishes:

| Service | URL |
|---|---|
| Web app (frontend) | http://localhost/ |
| Backend REST API | http://localhost:8080/api |
| Swagger / OpenAPI UI | http://localhost:8080/swagger-ui/index.html |
| Actuator health | http://localhost:8080/actuator/health |
| Prometheus metrics | http://localhost:8080/actuator/prometheus |

The frontend's nginx config reverse-proxies `/api/*`, `/actuator/*`, `/swagger-ui/*`, and `/v3/api-docs` to the backend container, so the browser only ever talks to port 80.

### Stopping / cleaning up

```bash
./scripts/stop.sh              # stop containers, keep DB data
./scripts/stop.sh --volumes    # stop containers and wipe the Postgres volume
```

---

## 4. Demo credentials

Seed data (`database/seed.sql`) creates three fixed demo accounts (password is the same for all: **`Password@123`**) plus ~500 randomly generated customers with the same password:

| Role | Email | Password |
|---|---|---|
| Customer | `customer@hotfood.com` | `Password@123` |
| Admin | `admin@hotfood.com` | `Password@123` |
| Support | `support@hotfood.com` | `Password@123` |

Log in at http://localhost/login. Admin/Support roles unlock the **Admin** section in the sidebar.

---

## 5. What's seeded in the database

`database/schema.sql` defines the schema (users, accounts, beneficiaries, transactions, investments, loans, cards, card_transactions, notifications, audit_logs, login_history) with indexes and foreign keys. `database/seed.sql` populates it on first Postgres startup (via `docker-entrypoint-initdb.d`) with:

- ~500 users (1–2 accounts each)
- ~5,000 transactions with realistic merchants/categories/timestamps
- ~1,000 beneficiaries
- ~500 FD + ~500 RD investment records
- ~100 loans (personal/home/car)
- Credit cards + card transactions for ~60% of customers
- Notifications and login history for every user

To re-seed from scratch: `./scripts/stop.sh --volumes && ./scripts/run.sh`.

---

## 6. Functional modules

- **Auth** — register, login, logout, forgot/reset password, JWT session, role-based access (Customer / Admin / Support)
- **Dashboard** — balances, net worth, credit score, income vs. expense chart, category-spend donut chart, upcoming bills, recent transactions
- **Fund Transfer** — IMPS/NEFT/RTGS transfer form with validation, animated success modal + printable receipt
- **Beneficiaries** — add/edit/delete/search/favorite
- **Transaction History** — paginated, filterable, sortable table with CSV/Excel/PDF export
- **Wealth Management** — FD/RD booking with a live interactive maturity calculator
- **Credit Card** — mock card, outstanding/minimum due, bill pay, reward points, recent purchases
- **Loans** — personal/home/car loans, EMI calculator, foreclosure simulation
- **Profile** — edit details, photo upload, masked PAN/Aadhaar, password change
- **Notifications** — inbox with unread state and mark-read
- **Admin Panel** — user/account/transaction/audit-log/login-history views with a summary dashboard

---

## 7. APM Simulation API (the core purpose of this app)

All endpoints below are under `/api/simulate` and are **public** (no JWT required) so they're trivial to hit from load-testing tools. See `postman/HotFood-Banking.postman_collection.json` for a ready-made request collection covering these plus every business endpoint.

| Endpoint | Purpose |
|---|---|
| `GET /api/simulate/latency/fast` | ~50–100ms response |
| `GET /api/simulate/latency/medium` | ~500ms response |
| `GET /api/simulate/latency/slow` | ~2s response |
| `GET /api/simulate/latency/very-slow` | ~5s response |
| `GET /api/simulate/latency/random` | random 100–3000ms |
| `GET /api/simulate/cpu?durationMs=2000` | busy-loop CPU spike across worker threads |
| `GET /api/simulate/memory?sizeMb=50&holdMs=5000` | allocates and briefly holds large byte arrays (visible in heap/GC metrics) |
| `GET /api/simulate/db?complexity=light\|heavy` | real Postgres queries — heavy = multi-table joins / large result sets / slow query |
| `GET /api/simulate/thread?count=20&durationMs=3000` | submits blocking tasks to stress the thread pool |
| `GET /api/simulate/error/{type}` | `type` ∈ `400,401,403,404,500,timeout,npe,sql,illegal-state,business` — deliberately triggers that error/exception |
| `GET /api/simulate/external/{service}` | `service` ∈ `upi,payment-gateway,sms,email,credit-bureau` — mocked external call with randomized success/failure/timeout, wrapped in a Resilience4j circuit breaker + retry |

**Scheduled background jobs** (visible as recurring background-thread activity to APM agents):

| Job | Interval |
|---|---|
| Interest calculation | every 60s |
| Transaction cleanup | every 5 min |
| Notification cleanup | every 5 min |
| Audit log archival | every 10 min |

**In-app control panel** — log in and open **Performance Lab** in the sidebar (`/performance-lab`) for a UI to fire any of the above on demand, watch a live result feed (status/latency per call), and toggle an **Auto Traffic Generator** that continuously fires a randomized mix of calls to keep APM/RUM dashboards populated without manual clicking.

**Load testing** — a k6 script is provided at `performance/load-test.js`:

```bash
k6 run performance/load-test.js
# or against a different host:
k6 run -e BASE_URL=http://your-host:8080 performance/load-test.js
```

**RUM signal generation (frontend)** — the frontend naturally produces real browser telemetry for RUM agents to capture: `PerformanceObserver`-based navigation/resource/LCP logging (`utils/rum.js`), global `window.onerror` / `unhandledrejection` capture, and a small randomized artificial-delay injector on non-critical GET requests (`services/api.js`) to vary page load times. Install your APM vendor's browser/RUM snippet in `frontend/index.html` to start capturing this traffic — none is hardcoded to a specific vendor.

---

## 8. Logging & monitoring

- Structured **JSON logs** to stdout in non-local profiles (`logback-spring.xml`, via `logstash-logback-encoder`) — pipe container logs straight into your log-ingestion pipeline (Elastic, Datadog, Splunk, etc.)
- **Spring Boot Actuator** exposes `health`, `info`, `metrics`, `prometheus`, `circuitbreakers`, `scheduledtasks`
- **Micrometer + Prometheus** registry at `/actuator/prometheus` (JVM, HTTP, datasource, and scheduled-task metrics out of the box)
- **Swagger/OpenAPI** at `/swagger-ui/index.html` documents every REST endpoint

---

## 9. Project structure

```
frontend/       React SPA (Vite, Tailwind, dark theme)
backend/        Spring Boot 3 / Java 21 REST API (Maven, builds banking-app.jar)
database/       schema.sql, seed.sql, backups/ (created by backup-db.sh)
docker/         Dockerfile.backend, Dockerfile.frontend, nginx.conf
docker-compose.yml
scripts/        build.sh run.sh stop.sh logs.sh backup-db.sh restore-db.sh
postman/        Postman collection (business + simulation + monitoring endpoints)
performance/    k6 load-test script
docs/           (reserved for additional documentation)
```

---

## 10. Operational scripts (`scripts/`)

| Script | Purpose |
|---|---|
| `build.sh` | Build all Docker images without starting them |
| `run.sh` | Build + start the full stack, wait for backend health, print URLs |
| `stop.sh [--volumes]` | Stop the stack; `--volumes` also wipes the Postgres data volume |
| `logs.sh [service]` | Tail logs for one service (`backend`/`frontend`/`postgres`) or all |
| `backup-db.sh` | `pg_dump` the database to `database/backups/bankingdb_<timestamp>.sql` |
| `restore-db.sh <file>` | Restore the database from a backup file (destructive, asks for confirmation) |

---

## 11. Running the backend jar standalone (without Docker)

If you want to run just the backend on a Linux host with its own JDK 21 and a reachable Postgres instance:

```bash
cd backend
JAVA_HOME=/path/to/jdk-21 mvn -DskipTests package
java -jar target/banking-app.jar \
  --spring.datasource.url=jdbc:postgresql://<db-host>:5432/bankingdb \
  --spring.datasource.username=banking_user \
  --spring.datasource.password=banking_pass \
  --jwt.secret=<your-base64-secret>
```

> The Maven build requires **JDK 21** specifically — if your default `mvn`/`java` resolve to an older JDK, point `JAVA_HOME` at a JDK 21 install before building. The Docker build stage already uses a JDK 21 image, so this only matters for building outside Docker.

---

## 12. Security notes

- JWT-based auth with BCrypt password hashing
- CORS is enabled (origins configurable via `CORS_ORIGINS` env var in `docker-compose.yml`); CSRF is disabled (stateless JWT API, no cookie-based session)
- `/api/simulate/**` and `/actuator/**` are intentionally left unauthenticated so load-testing tools can hit them directly — **do not expose this deployment on the public internet without putting it behind a gateway/VPN**, since this is a test/demo app, not a hardened production system

---

## 13. Troubleshooting

- **Backend never becomes healthy**: `./scripts/logs.sh backend` — usually a Postgres connection issue; confirm the `postgres` container is healthy first with `docker compose ps`.
- **Port already in use**: change the host-side port mappings in `docker-compose.yml` (`"80:80"`, `"8080:8080"`, `"5432:5432"`).
- **Want a clean slate**: `./scripts/stop.sh --volumes && ./scripts/run.sh` re-creates the database and re-runs the seed script.
