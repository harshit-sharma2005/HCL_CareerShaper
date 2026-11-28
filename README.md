# RIMS - Retail Inventory Management System

Full-stack **Java (Spring Boot) + React** web application for **XYZ Retail Corporation** to track inventory in real time across warehouses and stores, process sales orders, manage suppliers and purchase orders, scan barcodes/RFID tags, and report on inventory KPIs.

| | |
| --- | --- |
| **Project code** | `PRG_RIMS_001` |
| **Domain** | Retail |
| **Author** | Harshit Sharma |
| **Repository** | https://github.com/harshit-sharma2005/HCL_CareerShaper |
| **Stack** | Java 17 · Spring Boot 3.3 · Spring Data JPA · PostgreSQL / H2 · React 19 · Vite · Docker · Jenkins |

## Problem statement

XYZ Retail runs 500+ stores and several warehouses. Manual tracking causes inaccurate stock data, stockouts and overstocking, and no real-time view of stock across locations. RIMS replaces spreadsheets with one system where every stock change is validated and audited.

## Features by epic

| Epic (from project brief) | What is implemented |
| --- | --- |
| **Product Catalog Management** | Create / edit / delete products with SKU, name, category, price, description; search and category filter |
| **Inventory Tracking and Management** | Real-time stock per product and **location** (warehouse / store), reorder points, **low-stock alerts**, stock in/out movements with full audit trail, location filter |
| **Order Management** | Sales orders: capture → **fulfil** (allocates stock, blocks overselling) → deliver → return (stock back in); cancel while placed |
| **Supplier Management** | Supplier directory, **purchase orders** (raise → receive adds stock / cancel), supplier performance (POs, units received, delivery rate) |
| **Barcode and RFID Integration** | Scan box on Inventory: USB barcode scanners / RFID readers type the tag value + Enter → product lookup via `GET /api/products/scan/{code}` → movement recorded with reference "Barcode scan" |
| **Reporting and Analytics** | Dashboard KPIs (stock value, low stock, fulfilment rate), stock by location, inventory value by category, sales by product, inventory turnover, CSV exports |
| **User Management and Access Control** | Login with BCrypt-hashed passwords, roles **ADMIN / MANAGER / STAFF**, permissions enforced on the server, user admin screen |
| **System Integration** | CSV export endpoint (`/api/reports/inventory.csv`) and UI exports for ERP / accounting import; REST API for any other system |

## Screenshots

| Dashboard | Inventory + barcode scan |
| --- | --- |
| ![Dashboard](screenshots/dashboard.png) | ![Inventory](screenshots/inventory.png) |
| **Sales orders** | **Reports & analytics** |
| ![Orders](screenshots/orders.png) | ![Reports](screenshots/reports.png) |

More in [screenshots/](screenshots/).

## Architecture

```text
React (Vite)  ──REST + Bearer token──►  Spring Boot
                                         ├─ AccessControl (role checks)
                                         ├─ RimsController   products, suppliers, stock, dashboard, CSV
                                         ├─ OrderController  sales orders, purchase orders
                                         ├─ UserController   login, users
                                         ├─ InventoryService every stock change (validated + audited)
                                         └─ JPA repositories ──► PostgreSQL (H2 for local dev)
```

Diagrams (flow, order state machines, ER model, role matrix): [docs/architecture.md](docs/architecture.md).

## Project structure

```text
backend/                          Spring Boot (Maven)
  src/main/java/com/rims/
    RimsApplication.java          entry point
    Domain.java                   JPA entities: Product, Supplier, StockTransaction,
                                  SalesOrder, PurchaseOrder, AppUser
    Repositories.java             Spring Data JPA repositories
    InventoryService.java         stock movement business logic
    RimsController.java           catalog, inventory, suppliers, dashboard, reports API
    OrderController.java          sales + purchase order API
    UserController.java           authentication + user management API
    Security.java                 tokens, role-based access control, CORS, BCrypt
    ApiErrors.java                JSON error responses
    SeedData.java                 demo data
  src/test/java/com/rims/         integration tests (JUnit 5 + MockMvc)
frontend/                         React + Vite
  src/main.jsx                    app shell, login, navigation
  src/pages.jsx                   screens (dashboard, products, inventory, orders, ...)
  src/Modal.jsx                   create/edit forms
  src/api.js                      API client and helpers
docs/architecture.md              diagrams
docker-compose.yml                PostgreSQL + backend
Jenkinsfile                       CI/CD pipeline
```

## Run locally

Prerequisites: **Java 17+, Maven 3.9+, Node.js 18+** (Docker optional for PostgreSQL).

```bash
# 1. Backend  ->  http://localhost:8080
cd backend
mvn spring-boot:run

# 2. Frontend ->  http://localhost:5173
cd frontend
npm install
npm run dev
```

By default the backend uses a file-based H2 database (`backend/data/`), so no database install is needed. Demo data is created on first start.

**PostgreSQL with Docker:** `docker compose up --build` (backend on port 8080, database `rims`/`rims`).

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@rims.com | admin123 |
| Manager | manager@rims.com | manager123 |
| Staff | staff@rims.com | staff123 |

## API endpoints

All endpoints except login need header `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/login` | Sign in, returns token + user |
| POST | `/api/auth/logout` | Sign out |
| GET/POST | `/api/products` | List (optional `?search=`) / create products |
| PUT/DELETE | `/api/products/{id}` | Update / delete a product |
| GET | `/api/products/scan/{code}` | Barcode / RFID lookup |
| GET/POST | `/api/suppliers` | List / create suppliers |
| PUT/DELETE | `/api/suppliers/{id}` | Update / delete a supplier |
| GET/POST | `/api/transactions` | Stock movement history / record movement |
| GET/POST | `/api/orders` | List / place sales orders |
| PATCH | `/api/orders/{id}?status=` | FULFILLED, DELIVERED, RETURNED, CANCELLED |
| GET/POST | `/api/purchase-orders` | List / raise purchase orders |
| PATCH | `/api/purchase-orders/{id}?status=` | RECEIVED, CANCELLED |
| GET | `/api/dashboard` | KPI summary |
| GET | `/api/reports/inventory.csv` | Inventory CSV for ERP / accounting |
| GET/POST/PUT/DELETE | `/api/users` | User management (ADMIN only) |

## Testing

```bash
cd backend
mvn test
```

`RimsApplicationTests` (JUnit 5 + MockMvc, in-memory H2) covers:

- login rejects bad passwords and anonymous requests; password hash is never returned
- role-based access (staff cannot edit the catalog; only admin manages users)
- fulfilling a sales order deducts stock; overselling is rejected; invalid status changes are rejected
- receiving a purchase order adds stock
- editing a product cannot change stock; invalid product input returns 400

## Agile delivery

Built in sprints following the brief's epic plan (Product Catalog → Inventory Tracking → Orders → Suppliers → Barcode → Reporting → User Management → Integration), with user stories prioritised by WSJF, acceptance criteria per story, and CI via the [Jenkinsfile](Jenkinsfile).

## Limitations / future work

- Login tokens are held in memory (restart = sign in again); production would use Spring Security + JWT
- One location per product record; stock transfers between locations are not modelled
- Direct ERP connectors (SAP etc.) are not built; integration is via REST and CSV
- Kubernetes manifests are not included (Docker image + compose only)
