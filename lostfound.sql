-- =====================================================
-- CAMPUS LOST & FOUND SYSTEM  |  CAP206 DBMS Project
-- Import: phpMyAdmin > apna database select karo > Import
-- (InfinityFree me CREATE DATABASE allowed nahi hai,
--  isliye panel me pehle database bana lo, phir import karo)
-- =====================================================

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS messages, claims, items, locations, categories, students;
SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================
-- PART 1: DDL  (Unit II) - tables banana
-- Keys, NOT NULL, UNIQUE, DEFAULT, CHECK-type ENUM (Unit I constraints)
-- =====================================================

CREATE TABLE students (
    student_id INT AUTO_INCREMENT PRIMARY KEY,          -- Primary Key
    name       VARCHAR(100) NOT NULL,                   -- NOT NULL constraint
    roll_no    VARCHAR(20)  NOT NULL UNIQUE,            -- UNIQUE key (candidate key)
    email      VARCHAR(100) NOT NULL UNIQUE,
    phone      VARCHAR(15)  NULL,                       -- NULL allowed
    password   VARCHAR(255) NOT NULL,                   -- PHP password_hash() store hoga
    role       ENUM('student','admin') DEFAULT 'student'  -- DEFAULT constraint
) ENGINE=InnoDB;

CREATE TABLE categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE locations (
    location_id INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(80) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE items (
    item_id     INT AUTO_INCREMENT PRIMARY KEY,
    type        ENUM('Lost','Found') NOT NULL,
    title       VARCHAR(100) NOT NULL,
    description TEXT NULL,
    category_id INT NOT NULL,
    location_id INT NOT NULL,
    reported_by INT NOT NULL,
    item_date   DATE NOT NULL,
    kept_at     VARCHAR(100) NULL,                      -- Found item abhi kahan rakha hai
    status      ENUM('Open','Claimed','Returned','Expired') DEFAULT 'Open',
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(category_id),   -- Foreign Key
    FOREIGN KEY (location_id) REFERENCES locations(location_id),
    FOREIGN KEY (reported_by) REFERENCES students(student_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE claims (
    claim_id     INT AUTO_INCREMENT PRIMARY KEY,
    item_id      INT NOT NULL,                          -- Found item jispe claim hua
    lost_item_id INT NULL,                              -- Owner ki Lost report (optional)
    claimant_id  INT NOT NULL,                          -- Jo claim kar raha hai
    status       ENUM('Pending','Approved','Rejected') DEFAULT 'Pending',
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (item_id)      REFERENCES items(item_id) ON DELETE CASCADE,
    FOREIGN KEY (lost_item_id) REFERENCES items(item_id) ON DELETE SET NULL,
    FOREIGN KEY (claimant_id)  REFERENCES students(student_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE messages (
    msg_id    INT AUTO_INCREMENT PRIMARY KEY,
    claim_id  INT NOT NULL,
    sender_id INT NOT NULL,
    message   TEXT NOT NULL,
    sent_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (claim_id)  REFERENCES claims(claim_id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES students(student_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ALTER (DDL): index lagana taaki search tez ho
ALTER TABLE items ADD INDEX idx_match (category_id, location_id, status);

-- =====================================================
-- PART 2: DML  (Unit II) - INSERT sample data
-- NOTE: password abhi dummy hai. Asli login ke liye register page se
-- naya account banana (PHP hash banayega).
-- =====================================================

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

INSERT INTO students (name, roll_no, email, phone, password, role) VALUES
('Rahul Sharma', 'BCA001', 'rahul@example.com', '9000000001', 'dummy_hash_1', 'student'),
('Priya Verma',  'BCA002', 'priya@example.com', '9000000002', 'dummy_hash_2', 'student'),
('Amit Singh',   'BCA003', 'amit@example.com',  NULL,         'dummy_hash_3', 'student'),
('Admin',        'ADMIN',  'admin@example.com', NULL,         'dummy_hash_4', 'admin');

INSERT INTO items (type, title, description, category_id, location_id, reported_by, item_date, kept_at) VALUES
('Lost',  'Black Redmi phone', 'Black cover, crack on corner', 1, 1, 1, '2026-12-01', NULL),
('Found', 'Black phone',       'Mila Library table par',      1, 1, 2, '2026-12-02', 'Library desk'),
('Lost',  'Blue water bottle', 'Milton bottle',               3, 2, 3, '2026-12-02', NULL),
('Found', 'ID card (Amit)',    'BCA 3rd sem ID card',         2, 3, 1, '2026-12-02', 'Security Office'),
('Lost',  'Maths book',        'RS Aggarwal',                 4, 1, 2, '2026-10-15', NULL);

INSERT INTO claims (item_id, lost_item_id, claimant_id) VALUES (2, 1, 1);

-- UPDATE aur DELETE example (DML)
-- UPDATE students SET phone = '9111111111' WHERE student_id = 3;
-- DELETE FROM items WHERE item_id = 5;

-- =====================================================
-- PART 3: VIEWS  (Unit II)
-- =====================================================

CREATE OR REPLACE VIEW open_items_view AS
SELECT i.item_id, i.type, i.title, c.name AS category, l.name AS location,
       s.name AS reported_by, i.item_date, i.kept_at
FROM items i
JOIN categories c ON i.category_id = c.category_id
JOIN locations  l ON i.location_id = l.location_id
JOIN students   s ON i.reported_by = s.student_id
WHERE i.status = 'Open';

-- Use: SELECT * FROM open_items_view;

-- =====================================================
-- PART 4: QUERIES  (JOINs + built-in functions)
-- Ek ek chalake dekho, phpMyAdmin > SQL tab
-- =====================================================

-- Q1. INNER JOIN: item ke saath category, location aur student ka naam
SELECT i.title, i.type, c.name AS category, l.name AS location, s.name AS reported_by
FROM items i
INNER JOIN categories c ON i.category_id = c.category_id
INNER JOIN locations  l ON i.location_id = l.location_id
INNER JOIN students   s ON i.reported_by = s.student_id;

-- Q2. SELF JOIN: Lost aur Found items ka MATCH (same category + same location)
-- Ek hi table items ko do baar use kiya (L = Lost, F = Found)
SELECT L.item_id AS lost_id, L.title AS lost_item,
       F.item_id AS found_id, F.title AS found_item,
       c.name AS category, lo.name AS location, F.kept_at
FROM items L
JOIN items F       ON L.category_id = F.category_id
                  AND L.location_id = F.location_id
JOIN categories c  ON L.category_id = c.category_id
JOIN locations lo  ON L.location_id = lo.location_id
WHERE L.type = 'Lost' AND F.type = 'Found'
  AND L.status = 'Open' AND F.status = 'Open';

-- Q3. LEFT JOIN: aise items jinpe abhi tak koi claim nahi aaya
SELECT i.item_id, i.title, i.type
FROM items i
LEFT JOIN claims c ON i.item_id = c.item_id
WHERE c.claim_id IS NULL;

-- Q4. RIGHT JOIN: sabhi students, chahe unhone koi report ki ho ya nahi
SELECT s.name, i.title
FROM items i
RIGHT JOIN students s ON i.reported_by = s.student_id;

-- Q5. FULL JOIN (MySQL me nahi hota, LEFT + RIGHT ka UNION se banate hain)
SELECT s.name, i.title FROM students s LEFT JOIN items i ON s.student_id = i.reported_by
UNION
SELECT s.name, i.title FROM students s RIGHT JOIN items i ON s.student_id = i.reported_by;

-- Q6. Aggregate functions + GROUP BY (Dashboard)
SELECT type, status, COUNT(*) AS total
FROM items
GROUP BY type, status;

-- Q7. Category wise kitne items (HAVING)
SELECT c.name, COUNT(*) AS total
FROM items i JOIN categories c ON i.category_id = c.category_id
GROUP BY c.name
HAVING COUNT(*) >= 1
ORDER BY total DESC;

-- Q8. Built-in functions: NOW(), DATEDIFF(), UPPER(), CONCAT()
SELECT item_id, UPPER(title) AS title,
       DATEDIFF(NOW(), item_date) AS days_old,
       CONCAT(type, ' - ', status) AS info
FROM items;

-- Q9. 30 din se purane Open items ko Expired karo
UPDATE items
SET status = 'Expired'
WHERE status = 'Open' AND DATEDIFF(NOW(), item_date) > 30;

-- =====================================================
-- PART 5: TRANSACTION  (Unit IV - ACID)
-- Claim approve karna: 3 kaam ek saath, ya koi nahi.
-- Kisi ek me error aaye to ROLLBACK, sab undo.
-- =====================================================

START TRANSACTION;

UPDATE claims SET status = 'Approved' WHERE claim_id = 1;            -- 1. claim approve
UPDATE items  SET status = 'Claimed'
WHERE item_id IN (SELECT item_id FROM claims WHERE claim_id = 1);    -- 2. item claimed
INSERT INTO messages (claim_id, sender_id, message)
VALUES (1, 2, 'Claim approve ho gaya. Phone Library desk par hai.'); -- 3. pehla message

COMMIT;
-- Galti ho jaye to COMMIT ki jagah: ROLLBACK;

-- Item hand-over ke baad Returned:
-- UPDATE items SET status = 'Returned' WHERE item_id IN (1, 2);

-- =====================================================
-- PART 6: CONCURRENCY  (Unit V - Locking)
-- Do log ek saath ek item claim kare to row lock lagta hai.
-- (PHP code me ye use hoga)
-- =====================================================
-- START TRANSACTION;
-- SELECT status FROM items WHERE item_id = 2 FOR UPDATE;  -- row lock
-- UPDATE items SET status = 'Claimed' WHERE item_id = 2 AND status = 'Open';
-- COMMIT;

-- =====================================================
-- PART 7: DCL  (Unit II / Practicals)
-- NOTE: InfinityFree par GRANT/REVOKE/CREATE USER allowed nahi hai.
-- Ye XAMPP (laptop) par chalake sir ko dikha sakte ho, ya report me likho.
-- =====================================================
-- CREATE USER 'lf_admin'@'localhost'   IDENTIFIED BY 'admin123';
-- CREATE USER 'lf_student'@'localhost' IDENTIFIED BY 'student123';
-- GRANT ALL PRIVILEGES ON lostfound.* TO 'lf_admin'@'localhost';
-- GRANT SELECT, INSERT, UPDATE ON lostfound.* TO 'lf_student'@'localhost';
-- REVOKE UPDATE ON lostfound.* FROM 'lf_student'@'localhost';

-- =====================================================
-- PART 8: BACKUP / RECOVERY  (Unit V)
-- Command prompt me (SQL tab me nahi):
--   mysqldump -u root -p lostfound > backup.sql      (backup)
--   mysql -u root -p lostfound < backup.sql          (restore)
-- InfinityFree me phpMyAdmin > Export se bhi backup milta hai.
-- =====================================================
