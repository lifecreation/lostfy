# Lostfy — Campus Lost & Found System

**Lostfy** is a mobile-first Campus Lost & Found web application built with **HTML, CSS (Claymorphism UI), JavaScript**, **Firebase Authentication**, and **Supabase (PostgreSQL)**, alongside a complete **MySQL DBMS script** (`lostfound.sql`).

---

## 1. System Architecture

```mermaid
flowchart LR
    U["Student / Admin Browser"] --> UI["Lostfy Frontend (HTML + Claymorphism CSS + app.js)"]
    UI -->|"Google Sign-In & Email/Password Auth"| FA["Firebase Authentication"]
    UI -->|"REST API (Items, Claims, Chats, Students)"| SB["Supabase PostgreSQL"]
    SB --> T1["students"]
    SB --> T2["categories & locations"]
    SB --> T3["items"]
    SB --> T4["claims"]
    SB --> T5["messages"]
```

---

## 2. Database ER Diagram

```mermaid
erDiagram
    students ||--o{ items : "reports (reported_by)"
    categories ||--o{ items : "classifies (category_id)"
    locations ||--o{ items : "locates (location_id)"
    items ||--o{ claims : "claimed_in (item_id)"
    items ||--o{ claims : "linked_lost (lost_item_id)"
    students ||--o{ claims : "submits (claimant_id)"
    claims ||--o{ messages : "has_claim_chat (claim_id)"
    items ||--o{ messages : "has_direct_chat (item_id)"
    students ||--o{ messages : "sends (sender_id)"
    students ||--o{ messages : "receives (receiver_id)"

    students {
        int student_id PK
        varchar name
        varchar roll_no UK
        varchar email UK
        varchar phone
        varchar password
        varchar role
    }
    categories {
        int category_id PK
        varchar name UK
    }
    locations {
        int location_id PK
        varchar name UK
    }
    items {
        int item_id PK
        varchar type
        varchar title
        text description
        int category_id FK
        int location_id FK
        int reported_by FK
        date item_date
        varchar kept_at
        varchar status
    }
    claims {
        int claim_id PK
        int item_id FK
        int lost_item_id FK
        int claimant_id FK
        varchar status
    }
    messages {
        int msg_id PK
        int claim_id FK
        int item_id FK
        int sender_id FK
        int receiver_id FK
        text message
        timestamptz sent_at
    }
```

---

## 3. Lost, Claim & Chat Workflow

```mermaid
sequenceDiagram
    actor Finder
    actor Owner
    participant App as Lostfy App
    participant Auth as Firebase Auth
    participant DB as Supabase DB

    Finder->>Auth: Sign Up / Login (Google or Email)
    Auth-->>App: Verified User
    Finder->>App: Submit Found Item Report
    App->>DB: INSERT INTO items (status = Open)

    Owner->>App: Search / Browse Open Items
    App->>DB: SELECT matching Lost & Found items
    Owner->>App: Direct Chat or Submit Claim
    App->>DB: INSERT INTO messages / claims

    Finder->>App: Approve Claim or Mark Returned
    App->>DB: UPDATE items SET status = Returned
```

---

## 4. Project Structure

| File | Purpose |
| :--- | :--- |
| `index.html` | Home dashboard with open counts, pastel bento cards, and recent items |
| `items.html` | Search and filter open Lost/Found items by category and location |
| `item.html` | Item details, matching items, direct chat, claim form, and Mark Returned |
| `report.html` | Submit a new Lost or Found item report |
| `claims.html` | Manage incoming claims (Approve / Reject / Mark Returned) and outgoing claims |
| `chats.html` | Dedicated Chats inbox to view conversations or message any reporter |
| `chat.html` | Real-time chat thread for direct item chats and approved claims |
| `admin.html` | Admin dashboard with stats, 30-day item expiry, and report deletion |
| `login.html` / `register.html` | Firebase Google Sign-In and Email/Password authentication |
| `app.js` | Shared app shell, navigation, Firebase Auth helpers, and Supabase REST API |
| `style.css` | Mobile-first Claymorphism theme and responsive layout |
| `favicon.svg` | Custom Lostfy app icon |
| `supabase_setup.sql` | PostgreSQL schema, `open_items_view`, indexes, and default categories/locations |
| `lostfound.sql` | Full MySQL DBMS script (DDL, DML, Views, JOINs, Transactions, Locking, DCL, Backup) |

---

## 5. SQL & DBMS Features Covered

- **DDL**: `CREATE TABLE`, `PRIMARY KEY`, `FOREIGN KEY` (`ON DELETE CASCADE`, `ON DELETE SET NULL`), `UNIQUE`, `NOT NULL`, `DEFAULT`, `CHECK` / `ENUM`, `ALTER TABLE ... ADD INDEX`.
- **DML**: `INSERT`, `UPDATE`, `DELETE`.
- **Views**: `open_items_view` joining `items`, `categories`, `locations`, and `students`.
- **Queries**: `INNER JOIN`, `SELF JOIN` (matching Lost & Found items), `LEFT JOIN`, `RIGHT JOIN`, `UNION` (Full Join), `GROUP BY`, `HAVING`, `COUNT()`, `UPPER()`, `DATEDIFF()`, `NOW()`, `CONCAT()`.
- **Transactions & Concurrency**: `START TRANSACTION`, `COMMIT`, `ROLLBACK`, `SELECT ... FOR UPDATE`.
- **DCL & Backup**: `CREATE USER`, `GRANT`, `REVOKE`, `mysqldump` / `mysql` restore commands (in `lostfound.sql`).

---

## 6. Setup

1. **Database (Supabase)**:
   - Create a project on [supabase.com](https://supabase.com/).
   - Open **SQL Editor > New query**, paste `supabase_setup.sql`, and click **Run**.
2. **Authentication (Firebase)**:
   - Create a project on [console.firebase.google.com](https://console.firebase.google.com/).
   - Enable **Email/Password** and **Google** under **Authentication > Sign-in method**.
   - Add your hosting domain under **Authentication > Settings > Authorized domains**.
3. **Configuration**:
   - Update `FIREBASE_CONFIG` and `SUPABASE_URL` / `SUPABASE_ANON_KEY` in `app.js`.
4. **Deploy / Run**:
   - Open `index.html` via a local web server or deploy the folder to **Cloudflare Workers**, **GitHub Pages**, or **Firebase Hosting**.
