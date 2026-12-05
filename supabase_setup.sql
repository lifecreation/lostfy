-- =====================================================
-- LOSTFY - CAMPUS LOST & FOUND - SUPABASE (PostgreSQL)
-- Supabase Dashboard > SQL Editor > New Query me paste karke RUN karo
-- =====================================================

DROP VIEW IF EXISTS open_items_view;
DROP TABLE IF EXISTS messages, claims, items, locations, categories, students CASCADE;

CREATE TABLE students (
    student_id SERIAL PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    roll_no    VARCHAR(20)  NOT NULL UNIQUE,
    email      VARCHAR(100) NOT NULL UNIQUE,
    phone      VARCHAR(15),
    password   VARCHAR(255) NOT NULL,
    role       VARCHAR(10)  NOT NULL DEFAULT 'student' CHECK (role IN ('student','admin'))
);

CREATE TABLE categories (
    category_id SERIAL PRIMARY KEY,
    name        VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE locations (
    location_id SERIAL PRIMARY KEY,
    name        VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE items (
    item_id     SERIAL PRIMARY KEY,
    type        VARCHAR(10) NOT NULL CHECK (type IN ('Lost','Found')),
    title       VARCHAR(100) NOT NULL,
    description TEXT,
    image_url   TEXT,
    category_id INT NOT NULL REFERENCES categories(category_id),
    location_id INT NOT NULL REFERENCES locations(location_id),
    reported_by INT NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    item_date   DATE NOT NULL,
    kept_at     VARCHAR(100),
    status      VARCHAR(10) NOT NULL DEFAULT 'Open' CHECK (status IN ('Open','Claimed','Returned','Expired')),
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE claims (
    claim_id     SERIAL PRIMARY KEY,
    item_id      INT NOT NULL REFERENCES items(item_id) ON DELETE CASCADE,
    lost_item_id INT REFERENCES items(item_id) ON DELETE SET NULL,
    claimant_id  INT NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    proof_note   TEXT,
    status       VARCHAR(10) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending','Approved','Rejected')),
    created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- If tables already exist in Supabase, run these 2 lines:
-- ALTER TABLE items ADD COLUMN IF NOT EXISTS image_url TEXT;
-- ALTER TABLE claims ADD COLUMN IF NOT EXISTS proof_note TEXT;

CREATE TABLE messages (
    msg_id      SERIAL PRIMARY KEY,
    claim_id    INT REFERENCES claims(claim_id) ON DELETE CASCADE,
    item_id     INT REFERENCES items(item_id) ON DELETE CASCADE,
    sender_id   INT NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    receiver_id INT REFERENCES students(student_id) ON DELETE CASCADE,
    message     TEXT NOT NULL,
    sent_at     TIMESTAMPTZ DEFAULT NOW()
);

-- Agar pehle se table bani ho to sirf ye 3 lines run karein:
-- ALTER TABLE messages ALTER COLUMN claim_id DROP NOT NULL;
-- ALTER TABLE messages ADD COLUMN IF NOT EXISTS item_id INT REFERENCES items(item_id) ON DELETE CASCADE;
-- ALTER TABLE messages ADD COLUMN IF NOT EXISTS receiver_id INT REFERENCES students(student_id) ON DELETE CASCADE;

CREATE INDEX idx_match ON items (category_id, location_id, status);

-- Default Categories & Locations (needed for dropdowns)
INSERT INTO categories (name) VALUES
('Electronics'), ('Stationery'), ('Personal Belonging'), ('Others');

INSERT INTO locations (name) VALUES
('Block 1 - 10'),
('Block 13 - 15'),
('Block 25 - 29'),
('Block 30 (Admin Block)'),
('Block 32'),
('Block 33'),
('Block 34 (CSE Block)'),
('Block 36 - 38'),
('Block 55 - 58'),
('Central Library'),
('Uni Mall'),
('Shanti Devi Mittal Auditorium'),
('Unipolis'),
('Uni Hospital'),
('Food Factory / Canteen'),
('Boys Hostel (BH-1 to BH-8)'),
('Girls Hostel (GH-1 to GH-6)'),
('Main Gate / Parking'),
('Sports Complex / Ground');

-- View
CREATE OR REPLACE VIEW open_items_view AS
SELECT i.item_id, i.type, i.title, c.name AS category, l.name AS location,
       s.name AS reported_by, i.item_date, i.kept_at
FROM items i
JOIN categories c ON i.category_id = c.category_id
JOIN locations  l ON i.location_id = l.location_id
JOIN students   s ON i.reported_by = s.student_id
WHERE i.status = 'Open';

-- Frontend (GitHub Pages) se direct access allow karne ke liye RLS disable
ALTER TABLE students   DISABLE ROW LEVEL SECURITY;
ALTER TABLE categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE locations  DISABLE ROW LEVEL SECURITY;
ALTER TABLE items      DISABLE ROW LEVEL SECURITY;
ALTER TABLE claims     DISABLE ROW LEVEL SECURITY;
ALTER TABLE messages   DISABLE ROW LEVEL SECURITY;
