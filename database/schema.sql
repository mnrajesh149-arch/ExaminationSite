-- Reference schema (MySQL 8). The application creates and updates these tables
-- automatically through Hibernate (spring.jpa.hibernate.ddl-auto=update),
-- so you do NOT need to run this file. It is here for documentation and for the report.

CREATE DATABASE IF NOT EXISTS examinationsite CHARACTER SET utf8mb4;
USE examinationsite;

CREATE TABLE users (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(40)  NOT NULL UNIQUE,
  email         VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name     VARCHAR(100) NOT NULL,
  role          VARCHAR(20)  NOT NULL,            -- ADMIN | STUDENT
  active        BIT NOT NULL DEFAULT 1,
  created_at    DATETIME(6)
);

CREATE TABLE students (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id    BIGINT NOT NULL UNIQUE,
  roll_no    VARCHAR(40),
  phone      VARCHAR(20),
  department VARCHAR(80),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE subjects (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(300)
);

CREATE TABLE tests (
  id               BIGINT AUTO_INCREMENT PRIMARY KEY,
  title            VARCHAR(150) NOT NULL,
  description      VARCHAR(500),
  subject_id       BIGINT NOT NULL,
  topic            VARCHAR(100),
  duration_minutes INT NOT NULL,
  max_marks        INT NOT NULL,
  published        BIT NOT NULL DEFAULT 0,
  created_at       DATETIME(6),
  FOREIGN KEY (subject_id) REFERENCES subjects(id)
);

CREATE TABLE questions (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  test_id       BIGINT NOT NULL,
  question_text VARCHAR(1000) NOT NULL,
  marks         INT NOT NULL,
  FOREIGN KEY (test_id) REFERENCES tests(id)
);

CREATE TABLE options (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  question_id BIGINT NOT NULL,
  option_text VARCHAR(500) NOT NULL,
  correct     BIT NOT NULL,
  FOREIGN KEY (question_id) REFERENCES questions(id)
);

CREATE TABLE exam_attempts (
  id           BIGINT AUTO_INCREMENT PRIMARY KEY,
  student_id   BIGINT NOT NULL,
  test_id      BIGINT NOT NULL,
  started_at   DATETIME(6),
  ends_at      DATETIME(6),
  submitted_at DATETIME(6),
  status       VARCHAR(20) NOT NULL,              -- IN_PROGRESS | SUBMITTED
  FOREIGN KEY (student_id) REFERENCES students(id),
  FOREIGN KEY (test_id) REFERENCES tests(id)
);

CREATE TABLE student_answers (
  id                 BIGINT AUTO_INCREMENT PRIMARY KEY,
  attempt_id         BIGINT NOT NULL,
  question_id        BIGINT NOT NULL,
  selected_option_id BIGINT NULL,
  FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id),
  FOREIGN KEY (question_id) REFERENCES questions(id),
  FOREIGN KEY (selected_option_id) REFERENCES options(id)
);

CREATE TABLE results (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  attempt_id      BIGINT NOT NULL UNIQUE,
  student_id      BIGINT NOT NULL,
  test_id         BIGINT NOT NULL,
  score           DOUBLE NOT NULL,
  max_score       DOUBLE NOT NULL,
  percentage      DOUBLE NOT NULL,
  correct_count   INT NOT NULL,
  total_questions INT NOT NULL,
  submitted_at    DATETIME(6),
  FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id),
  FOREIGN KEY (student_id) REFERENCES students(id),
  FOREIGN KEY (test_id) REFERENCES tests(id)
);
