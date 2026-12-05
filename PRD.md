# Product Requirements Document (PRD): Lostfy

**Product Name:** Lostfy — Campus Lost & Found System  
**Version:** 1.0  
**Platform:** Mobile-First Web Application (HTML, CSS, JavaScript)  
**Backend & Auth:** Firebase Authentication + Supabase (PostgreSQL)

---

## 1. Problem Statement
On college campuses, students frequently lose personal belongings (phones, ID cards, water bottles, books, keys) or find unattended items. Currently, recovery relies on scattered WhatsApp groups, physical notice boards, or visiting multiple security desks, resulting in low recovery rates and delayed communication.

## 2. Product Vision & Goals
**Lostfy** provides a centralized, fast, mobile-first platform where students can:
- Report lost or found items in under 30 seconds.
- Automatically discover matching Lost/Found reports by category and location.
- Communicate directly via in-app chat or submit a verified claim.
- Close the loop by marking items as **Returned**, removing resolved items from the open feed.

### Non-Goals (v1.0)
- Image/photo uploads to object storage.
- Push notifications or SMS alerts.
- Multi-campus tenant isolation.

---

## 3. Target Users & Personas

| Persona | Role | Primary Actions |
| :--- | :--- | :--- |
| **Student (Owner)** | `student` | Searches open items, submits Lost reports, chats with finders, submits claims |
| **Student (Finder)** | `student` | Submits Found reports (with `kept_at` location), approves/rejects claims, marks items Returned |
| **Campus Admin** | `admin` | Views dashboard stats, expires items older than 30 days, deletes invalid/spam reports |

---

## 4. Functional Requirements

### 4.1 Authentication (`login.html`, `register.html`, `app.js`)
- **Google Sign-In**: 1-click OAuth popup via Firebase Authentication.
- **Email & Password**: Registration with Full Name, Roll Number, Email, optional 10-digit Phone, and Password (min 6 chars), protected by Firebase email verification.
- **Profile Sync**: Automatically creates or fetches the student record in the Supabase `students` table.

### 4.2 Item Reporting & Discovery (`index.html`, `report.html`, `items.html`, `item.html`)
- **Submit Report**: Users select `Lost` or `Found`, title, description, category, campus location, date, and optional `kept_at` storage location.
- **Search & Filter**: Filter open items by title keyword, type (`Lost`/`Found`), category, and location.
- **Smart Matching**: `item.html` automatically queries opposite-type open items sharing the same `category_id` and `location_id`.
- **Mark as Returned**: The reporter can mark an open item as `Returned`, immediately removing it from open listings.

### 4.3 Claims & Direct Chat (`claims.html`, `chats.html`, `chat.html`)
- **Direct Chat**: Any logged-in user can start a direct conversation with an item's reporter (`chats.html` / `chat.html`).
- **Claim Workflow**: Claimants can claim a `Found` item (optionally linking their `Lost` report). Finders can **Approve** (marks item `Claimed`, rejects competing pending claims, opens claim chat) or **Reject**.
- **Handover**: Once handed over, the finder marks the item `Returned` (updating both the Found item and linked Lost item).

### 4.4 Admin Controls (`admin.html`)
- View item counts grouped by `type` and `status`.
- Bulk-expire `Open` items older than 30 days (`status = 'Expired'`).
- Delete individual reports.

---

## 5. System Architecture Diagram

```mermaid
flowchart LR
    U["Student / Admin Browser"] --> UI["Lostfy Claymorphism UI (HTML / CSS / app.js)"]
    UI -->|"Google OAuth & Email Verification"| FA["Firebase Authentication"]
    UI -->|"REST API (HTTPS)"| SB["Supabase PostgreSQL"]
    SB --> T1["students"]
    SB --> T2["categories & locations"]
    SB --> T3["items"]
    SB --> T4["claims"]
    SB --> T5["messages"]
```

---

## 6. Item & Claim State Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Open : Report Submitted
    Open --> Claimed : Finder Approves Claim
    Open --> Returned : Reporter Marks Found/Returned
    Open --> Expired : Admin Expires (> 30 days)
    Claimed --> Returned : Handover Completed
    Returned --> [*]
    Expired --> [*]
```

---

## 7. Database Entity-Relationship (ER) Diagram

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

## 8. End-to-End User Flow (Sequence Diagram)

```mermaid
sequenceDiagram
    actor Finder
    actor Owner
    participant App as Lostfy App
    participant Auth as Firebase Auth
    participant DB as Supabase PostgreSQL

    Finder->>Auth: Sign In (Google / Email)
    Auth-->>App: Verified User Session
    Finder->>App: Submit Found Item
    App->>DB: INSERT INTO items (status = Open)

    Owner->>App: Search Open Items & View Matches
    App->>DB: SELECT open items & matches
    Owner->>App: Start Direct Chat / Submit Claim
    App->>DB: INSERT INTO messages / claims

    Finder->>App: Approve Claim & Mark Returned
    App->>DB: UPDATE claims & items (status = Returned)
```

---

## 9. Non-Functional Requirements
- **UI/UX**: Mobile-first Claymorphism design (`430px` app container) with floating bottom navigation and `Plus Jakarta Sans` typography.
- **Security**: Only verified users (Google or verified email) can log in, report items, submit claims, or chat. HTML output is escaped via `e()` to prevent XSS.
- **Performance**: Indexed matching queries on `(category_id, location_id, status)` and parallel table loading via `Promise.all`.

---

## 10. Success Metrics
- **Recovery Rate**: Percentage of `Open` items transitioning to `Returned`.
- **Time to Match**: Average time between a `Lost` report and first chat/claim on a matching `Found` item.
- **Active Engagement**: Weekly reports submitted and resolved conversations in `messages`.
