# RIMS Architecture

## System flow

```mermaid
flowchart LR
  U[Admin / Manager / Staff] --> F[React + Vite frontend]
  S[Barcode / RFID scanner] -->|types SKU + Enter| F
  F -->|REST /api + Bearer token| A[AccessControl interceptor<br/>role-based permissions]
  A --> C[Spring Boot controllers<br/>Rims / Order / User]
  C --> I[InventoryService<br/>validated stock movements]
  C --> R[Spring Data JPA repositories]
  I --> R
  R --> D[(PostgreSQL / H2 dev database)]
  C -->|CSV export| E[ERP / accounting systems]
```

Every change to stock (manual movement, barcode scan, sales order fulfilment, order return,
purchase order receipt) goes through `InventoryService.move`, which rejects overselling and
writes a `StockTransaction` audit record.

## Order status flows

```mermaid
stateDiagram-v2
  [*] --> PLACED
  PLACED --> FULFILLED: stock OUT
  PLACED --> CANCELLED
  FULFILLED --> DELIVERED
  DELIVERED --> RETURNED: stock IN
```

```mermaid
stateDiagram-v2
  [*] --> ORDERED
  ORDERED --> RECEIVED: stock IN
  ORDERED --> CANCELLED
```

## Data model

```mermaid
erDiagram
  APP_USER { bigint id PK string firstName string lastName string email UK string password "BCrypt hash" string role "ADMIN|MANAGER|STAFF" datetime createdDate }
  PRODUCT { bigint id PK string sku UK "also barcode/RFID value" string name string category decimal price string location int quantity int minStock "reorder point" string description }
  SUPPLIER { bigint id PK string name string contact string email string phone }
  SALES_ORDER { bigint id PK string customerName bigint productId FK int quantity decimal unitPrice string status datetime createdDate datetime updatedDate }
  PURCHASE_ORDER { bigint id PK bigint supplierId FK bigint productId FK int quantity string status datetime createdDate datetime updatedDate }
  STOCK_TRANSACTION { bigint id PK bigint productId FK string type "IN|OUT" int quantity string reference datetime transactionDate }
  PRODUCT ||--o{ STOCK_TRANSACTION : records
  PRODUCT ||--o{ SALES_ORDER : "ordered in"
  PRODUCT ||--o{ PURCHASE_ORDER : "replenished by"
  SUPPLIER ||--o{ PURCHASE_ORDER : supplies
```

## Role permissions

| Action                                   | Admin | Manager | Staff |
| ---------------------------------------- | :---: | :-----: | :---: |
| View dashboard, inventory, reports       |   ✓   |    ✓    |   ✓   |
| Record stock movements / barcode scan    |   ✓   |    ✓    |   ✓   |
| Create and progress sales orders         |   ✓   |    ✓    |   ✓   |
| Edit products and suppliers              |   ✓   |    ✓    |       |
| Raise and receive purchase orders        |   ✓   |    ✓    |       |
| Manage users and roles                   |   ✓   |         |       |

Permissions are enforced on the server by `AccessControl` (in `Security.java`); the UI only
hides buttons the user cannot use.
