-- Online Quiz & Exam System: schema + seed data
-- NOTE: running this file RESETS the database (drops and recreates all tables).
-- Seed login accounts (password for all three: password123)
--   admin@quiz.com / teacher@quiz.com / student@quiz.com

CREATE DATABASE IF NOT EXISTS quiz_exam_system;
USE quiz_exam_system;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS attempt_answers;
DROP TABLE IF EXISTS attempts;
DROP TABLE IF EXISTS quiz_questions;
DROP TABLE IF EXISTS quizzes;
DROP TABLE IF EXISTS options;
DROP TABLE IF EXISTS questions;
DROP TABLE IF EXISTS subjects;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------- Tables ----------

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','teacher','student') NOT NULL DEFAULT 'student',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE subjects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  created_by INT NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subject_id INT NOT NULL,
  text TEXT NOT NULL,
  type ENUM('mcq','true_false') NOT NULL DEFAULT 'mcq',
  difficulty ENUM('easy','medium','hard') NOT NULL DEFAULT 'easy',
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE options (
  id INT AUTO_INCREMENT PRIMARY KEY,
  question_id INT NOT NULL,
  text VARCHAR(500) NOT NULL,
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE TABLE quizzes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  subject_id INT NULL,
  created_by INT NOT NULL,
  time_limit_minutes INT NOT NULL,
  start_time DATETIME NOT NULL,
  end_time DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE quiz_questions (
  quiz_id INT NOT NULL,
  question_id INT NOT NULL,
  PRIMARY KEY (quiz_id, question_id),
  FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE TABLE attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  quiz_id INT NOT NULL,
  student_id INT NOT NULL,
  start_time DATETIME NOT NULL,
  submit_time DATETIME NULL,
  score INT NULL,
  UNIQUE KEY one_attempt_per_student (quiz_id, student_id),
  FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE attempt_answers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  attempt_id INT NOT NULL,
  question_id INT NOT NULL,
  option_id INT NULL,
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  UNIQUE KEY one_answer_per_question (attempt_id, question_id),
  FOREIGN KEY (attempt_id) REFERENCES attempts(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
  FOREIGN KEY (option_id) REFERENCES options(id) ON DELETE SET NULL
);

-- ---------- Seed data ----------

INSERT INTO users (id, name, email, password_hash, role) VALUES
(1, 'Admin User',   'admin@quiz.com',   '$2b$10$tBjJ0iiUyaBvHMvGDYh3G.WwSg1Vb44J6zgA2IJmsSykNTAw4FttW', 'admin'),
(2, 'Teacher One',  'teacher@quiz.com', '$2b$10$tBjJ0iiUyaBvHMvGDYh3G.WwSg1Vb44J6zgA2IJmsSykNTAw4FttW', 'teacher'),
(3, 'Student One',  'student@quiz.com', '$2b$10$tBjJ0iiUyaBvHMvGDYh3G.WwSg1Vb44J6zgA2IJmsSykNTAw4FttW', 'student');

INSERT INTO subjects (id, name, created_by) VALUES
(1, 'Databases', 2),
(2, 'Programming', 2);

INSERT INTO questions (id, subject_id, text, type, difficulty, created_by) VALUES
(1, 1, 'Which SQL command is used to retrieve data from a table?', 'mcq', 'easy', 2),
(2, 1, 'Which key uniquely identifies each row in a table?', 'mcq', 'easy', 2),
(3, 1, 'Which clause filters groups after GROUP BY?', 'mcq', 'medium', 2),
(4, 1, 'Which normal form removes partial dependencies?', 'mcq', 'medium', 2),
(5, 1, 'A foreign key can reference the primary key of another table.', 'true_false', 'easy', 2),
(6, 2, 'Which keyword declares a constant in JavaScript?', 'mcq', 'easy', 2),
(7, 2, 'What does HTML stand for?', 'mcq', 'easy', 2),
(8, 2, 'Which HTTP method is normally used to create a new record?', 'mcq', 'medium', 2),
(9, 2, 'Which Node.js package is commonly used to hash passwords?', 'mcq', 'hard', 2),
(10, 2, 'React components must always be written as classes.', 'true_false', 'medium', 2);

INSERT INTO options (question_id, text, is_correct) VALUES
(1, 'SELECT', 1), (1, 'INSERT', 0), (1, 'DELETE', 0), (1, 'UPDATE', 0),
(2, 'Primary Key', 1), (2, 'Foreign Key', 0), (2, 'Index', 0), (2, 'View', 0),
(3, 'HAVING', 1), (3, 'WHERE', 0), (3, 'ORDER BY', 0), (3, 'LIMIT', 0),
(4, '2NF', 1), (4, '1NF', 0), (4, '3NF', 0), (4, 'BCNF', 0),
(5, 'True', 1), (5, 'False', 0),
(6, 'const', 1), (6, 'var', 0), (6, 'let', 0), (6, 'static', 0),
(7, 'HyperText Markup Language', 1), (7, 'High Transfer Markup Language', 0), (7, 'HyperText Machine Language', 0), (7, 'Home Tool Markup Language', 0),
(8, 'POST', 1), (8, 'GET', 0), (8, 'HEAD', 0), (8, 'OPTIONS', 0),
(9, 'bcrypt', 1), (9, 'express', 0), (9, 'cors', 0), (9, 'dotenv', 0),
(10, 'True', 0), (10, 'False', 1);

-- Ready-made quiz so Person C can test attempts without waiting for Create Quiz
INSERT INTO quizzes (id, title, subject_id, created_by, time_limit_minutes, start_time, end_time) VALUES
(1, 'Databases Basics Quiz', 1, 2, 10, '2026-12-01 00:00:00', '2027-01-31 23:59:00');

INSERT INTO quiz_questions (quiz_id, question_id) VALUES
(1, 1), (1, 2), (1, 3), (1, 4), (1, 5);