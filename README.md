# Hot Food Net Banking

A full-stack, production-shaped Retail FinTech net-banking application: authentication, dashboards, fund transfers, beneficiaries, transaction history, FD/RD investments, credit cards, loans, profile management, notifications, and an admin panel — backed by a real PostgreSQL database with ~500 customers and thousands of seeded transactions.

This app is designed to run directly on a **Linux host VM** (Ubuntu/Debian) using PostgreSQL, systemd, and nginx installed on the host — no containers.

---

## 1. Stack

| Layer | Technology |
|---|---|
| Frontend | Vue 3 (Composition API), Vite, Tailwind CSS, Axios, vue-router, Pinia, Chart.js (via vue-chartjs), lucide-vue-next |
| Backend | Java 21, Spring Boot 3.3, Maven, Spring Security + JWT, Hibernate/JPA, Bean Validation, Lombok, Resilience4j, Spring Boot Actuator, springdoc-openapi (Swagger) |
| Database | PostgreSQL 16 |
| Logging | SLF4J + Logback, structured JSON output via `logstash-logback-encoder` |
| Monitoring | Spring Boot Actuator (`/actuator/*`), Micrometer + Prometheus exposition (`/actuator/prometheus`) |
| Deployment | Host VM: systemd-managed backend service + nginx serving the static frontend build, local PostgreSQL |

---

## 2. Prerequisites (Ubuntu/Debian host)

- A user with `sudo` access
- Ports **80**, **8080**, and **5432** free on the host
- Internet access for `apt-get`/`npm`/`mvn` on first install (subsequent deploys can run offline if dependencies are cached)

`scripts/install.sh` installs everything else (PostgreSQL, nginx, OpenJDK 21, Node.js).

---

## 3. Quick start

```bash
git clone <this-repo-url> hot-food-banking
cd hot-food-banking

chmod +x scripts/*.sh          # if permissions were lost in transfer
sudo ./scripts/install.sh      # one-time: installs Postgres/nginx/JDK/Node, creates DB, installs systemd unit + nginx site
./scripts/deploy.sh            # builds the backend jar + frontend bundle, deploys them
./scripts/run.sh               # starts postgresql, banking-backend, nginx and waits for health check
```

When `run.sh` finishes:

| Service | URL |
|---|---|
| Web app (frontend) | http://localhost/ |
| Backend REST API | http://localhost:8080/api |
| Swagger / OpenAPI UI | http://localhost:8080/swagger-ui/index.html |
| Actuator health | http://localhost:8080/actuator/health |
| Prometheus metrics | http://localhost:8080/actuator/prometheus |

nginx (`/etc/nginx/sites-available/banking`, sourced from `deploy/nginx/banking.conf`) reverse-proxies `/api/*`, `/actuator/*`, `/swagger-ui/*`, and `/v3/api-docs` to the backend on `localhost:8080`, and serves the built Vue app for everything else, so the browser only ever talks to port 80.

### Redeploying after code changes

```bash
./scripts/deploy.sh    # rebuilds backend + frontend, restarts banking-backend, reloads nginx
```

### Stopping / cleaning up

```bash
./scripts/stop.sh              # stop banking-backend + nginx (postgresql stays running as a shared host service)
./scripts/stop.sh --drop-db    # also drop and recreate bankingdb, reloading schema + seed data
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

`database/schema.sql` defines the schema (users, accounts, beneficiaries, transactions, investments, loans, cards, card_transactions, notifications, audit_logs, login_history) with indexes and foreign keys. `database/seed.sql` populates it with:

- ~500 users (1–2 accounts each)
- ~5,000 transactions with realistic merchants/categories/timestamps
- ~1,000 beneficiaries
- ~500 FD + ~500 RD investment records
- ~100 loans (personal/home/car)
- Credit cards + card transactions for ~60% of customers
- Notifications and login history for every user

To re-seed from scratch: `./scripts/stop.sh --drop-db && ./scripts/run.sh`.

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

## 7. Logging & monitoring

- Structured **JSON logs** to stdout in non-local profiles (`logback-spring.xml`, via `logstash-logback-encoder`)
- **Spring Boot Actuator** exposes `health`, `info`, `metrics`, `prometheus`, `circuitbreakers`, `scheduledtasks`
- **Micrometer + Prometheus** registry at `/actuator/prometheus` (JVM, HTTP, datasource, and scheduled-task metrics out of the box)
- **Swagger/OpenAPI** at `/swagger-ui/index.html` documents every REST endpoint

---

## 8. Project structure

```
frontend/       Vue 3 SPA (Vite, Tailwind, dark theme)
backend/        Spring Boot 3 / Java 21 REST API (Maven, builds banking-app.jar)
database/       schema.sql, seed.sql, backups/ (created by backup-db.sh)
deploy/         systemd/banking-backend.service, nginx/banking.conf, env/banking-backend.env.example
scripts/        install.sh deploy.sh run.sh stop.sh logs.sh backup-db.sh restore-db.sh
postman/        Postman collection (business + monitoring endpoints)
docs/           (reserved for additional documentation)
```

---

## 9. Operational scripts (`scripts/`)

| Script | Purpose |
|---|---|
| `install.sh` | One-time host provisioning: installs Postgres/nginx/JDK 21/Node, creates the DB, loads schema+seed, installs the systemd unit and nginx site |
| `deploy.sh` | Builds the backend jar (`mvn package`) and frontend bundle (`npm run build`), deploys both, restarts `banking-backend`, reloads nginx |
| `run.sh` | Starts `postgresql`, `banking-backend`, `nginx`, waits for backend health, prints URLs |
| `stop.sh [--drop-db]` | Stops `banking-backend` + `nginx`; `--drop-db` also drops/recreates the database and reloads schema+seed |
| `logs.sh [service]` | Tails logs for one service (`backend`/`frontend`/`postgres`) or all, via `journalctl` |
| `backup-db.sh` | `pg_dump` the database to `database/backups/bankingdb_<timestamp>.sql` |
| `restore-db.sh <file>` | Restore the database from a backup file (destructive, asks for confirmation) |

---

## 10. Running the backend jar standalone

If you want to run just the backend on a host with its own JDK 21 and a reachable Postgres instance:

```bash
cd backend
JAVA_HOME=/path/to/jdk-21 mvn -DskipTests package
java -jar target/banking-app.jar \
  --spring.datasource.url=jdbc:postgresql://<db-host>:5432/bankingdb \
  --spring.datasource.username=banking_user \
  --spring.datasource.password=banking_pass \
  --jwt.secret=<your-base64-secret>
```

> The Maven build requires **JDK 21** specifically — if your default `mvn`/`java` resolve to an older JDK, point `JAVA_HOME` at a JDK 21 install before building.

Environment variables consumed by `application.yml` (also set in `/etc/default/banking-backend` when using the systemd unit): `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ORIGINS`.

---

## 11. Security notes

- JWT-based auth with BCrypt password hashing
- CORS is enabled (origins configurable via `CORS_ORIGINS` in `/etc/default/banking-backend`); CSRF is disabled (stateless JWT API, no cookie-based session)
- Change the default `DB_PASSWORD` and `JWT_SECRET` in `/etc/default/banking-backend` before exposing this beyond local use — the shipped defaults are demo-only

---

## 12. Troubleshooting

- **Backend never becomes healthy**: `./scripts/logs.sh backend` — usually a Postgres connection issue; confirm `systemctl status postgresql` is active first.
- **Port already in use**: check what's bound to 80/8080/5432 (`sudo ss -ltnp`) and stop the conflicting service, or adjust `server.port` in `application.yml` / the `listen` directive in `deploy/nginx/banking.conf`.
- **Want a clean slate**: `./scripts/stop.sh --drop-db && ./scripts/deploy.sh && ./scripts/run.sh` re-creates the database, rebuilds, and restarts everything.
