# Lostfy — Campus Lost & Found System

**Lostfy** is a mobile-first Campus Lost & Found web application built with **HTML, CSS (Claymorphism UI), JavaScript**, **Firebase Authentication**, and **Supabase (PostgreSQL)**, alongside a complete **MySQL DBMS script** (`lostfound.sql`).

---

## 1. System Architecture

```mermaid
flowchart LR
    U["Student / Admin Browser"] --> UI["Lostfy Claymorphism UI (HTML + CSS + app.js)"]
    UI -->|"Google Sign-In & Email/Password Auth"| FA["Firebase Authentication"]
    UI -->|"REST API (Items, Claims, Chats, Students)"| SB["Supabase PostgreSQL"]
    SB --> T1["students"]
    SB --> T2["categories & locations"]
    SB --> T3["items (with image_url)"]
    SB --> T4["claims (with proof_note)"]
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
        text image_url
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
        text proof_note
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
    Finder->>App: Submit Found Report + Photo
    App->>DB: INSERT INTO items (status = Open)

    Owner->>App: Search Items & View % Match Suggestions
    App->>DB: SELECT open items & matches
    Owner->>App: Submit Private Claim + Proof Note
    App->>DB: INSERT INTO claims (status = Pending)

    Finder->>App: Review Proof & Approve Claim
    App->>DB: UPDATE claims & items (status = Claimed)
    Owner->>App: Private Chat & Collect Item
    Finder->>App: Mark Returned (Removed from Open List)
```

---

## 4. Key Features

- **Unique Registration ID Auth**: One account per Registration ID (`roll_no` `UNIQUE` constraint + case-insensitive duplicate check) via Firebase **Google Sign-In** and **Email/Password + Email Verification**.
- **Lost & Found Reporting**: Report items with title validation (alphanumeric, no numbers-only), 500-char description, **Categories** (`Electronics`, `Stationery`, `Personal Belonging`, `Others`), **LPU Campus Blocks** + custom typed locations, date, and **Photo Upload / Live Camera Capture** (required for Found items, optional for Lost items).
- **Privacy Protection**: Public Found item pages mask reporter identity and hide sensitive identifying details and pickup location (`You can collect it at`) until a claim is **Approved**.
- **Smart Match Suggestions**: Weighted scoring (`findSmartMatches`) compares category, location, keywords, and date proximity to show `% Match` suggestions.
- **Controlled Claim & Chat Workflow**: Claimants submit a private verification `proof_note`; finders/admins approve or reject before unlocking WhatsApp-style bottom-anchored chat and pickup details.
- **Admin Moderation & Status Tracking**: View status counts, moderate pending claims, update item statuses (`Open`, `Claimed`, `Returned`, `Expired`), expire items older than 30 days, and delete reports.
- **Fast Loading**: Single cached `loadDB()` call per page load and Claymorphism shimmer skeleton loaders.

---

## 5. Project Structure

| File | Purpose |
| :--- | :--- |
| `index.html` | Home dashboard with open counts, pastel bento cards, and recent items |
| `items.html` | Search and filter open Lost/Found items by category and location |
| `item.html` | Item details, privacy controls, `% Match` suggestions, private claim, and Mark Returned |
| `report.html` | Submit Lost/Found reports with photo upload, live camera, and custom location |
| `claims.html` | Manage incoming claims (with proof review) and outgoing claims |
| `chats.html` | Dedicated Chats inbox |
| `chat.html` | WhatsApp-style bottom-anchored private chat |
| `admin.html` | Admin dashboard, status tracking, pending claims moderation, and 30-day expiry |
| `login.html` / `register.html` | Firebase Google Sign-In and Email/Password authentication |
| `app.js` | Shared app shell, Firebase Auth helpers, smart matching, image compression, and Supabase REST API |
| `style.css` | Mobile-first Claymorphism theme, WhatsApp-style chat bar, and shimmer skeletons |
| `favicon.svg` | Custom Lostfy app icon |
| `supabase_setup.sql` | PostgreSQL schema, `open_items_view`, indexes, and default categories/LPU locations |
| `lostfound.sql` | Full MySQL DBMS script (DDL, DML, Views, JOINs, Transactions, Locking, DCL, Backup) |
| `PRD.md` | Product Requirements Document with architecture, state, ER, and sequence diagrams |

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
   - Deploy the folder to **Cloudflare Workers**, **GitHub Pages**, or **Firebase Hosting**.
