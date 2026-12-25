# Board backend

REST API of a small post and comment board: sign in with a user name, write posts, comment on them. NestJS, TypeORM and MySQL.

Written in May 2025 as a test assignment, together with [board_frontend](https://github.com/kasidit-wansudon/board_frontend). It is kept as an example of that work and is **not maintained**. In December 2026 it was repaired so that it installs and runs again (Nest 10 and Nest 11 packages no longer fitted together, and the database settings were in the code), and the routes that only returned a sentence were finished or removed.

## Run

Needs Node 22 (22.22.3 or newer) or Node 24 (24.15 or newer), and MySQL 8 or newer.

```bash
git clone https://github.com/kasidit-wansudon/board_backend
cd board_backend
npm install
mysql -u root -p -e "CREATE DATABASE board"
cp .env.example .env      # enter your database user and password
npm run start:dev
```

The tables are created on the first start (`synchronize: true`, for development only).
The API answers on `http://localhost:30001`, Swagger is on `http://localhost:30001/api`.

## Test

```bash
npm test            # unit tests for posts, comments and users, no database needed
npm run test:e2e    # starts the application, needs the database from .env
```

The second command creates a user, a post and a comment in that database and deletes them again.

## What it does not do

- There is no real login: `POST /users/login` takes a user name without a password and creates the user if it is new. Anybody can change or delete any post and any comment. Do not put it on the internet.
- Users cannot be changed or deleted. `GET /users` and `GET /users/:id` show the id, the user name and the picture.

## Tables

### comments

| Column     | Type         | Description                 |
| ---------- | ------------ | --------------------------- |
| id         | int          | Primary key, auto-increment |
| text       | text         | เนื้อหาของคอมเมนต์          |
| post_id    | int          | Foreign key → posts.id      |
| created_by | varchar(255) | Username ผู้สร้างคอมเมนต์   |
| created_at | timestamp    | เวลาที่สร้าง (auto)         |

### posts

| Column     | Type         | Description                         |
| ---------- | ------------ | ----------------------------------- |
| id         | int          | Primary key, auto-increment         |
| category   | varchar(255) | หมวดหมู่โพสต์                       |
| title      | varchar(255) | หัวข้อโพสต์                         |
| content    | text         | เนื้อหาของโพสต์                     |
| created_at | datetime     | เวลาที่สร้าง (auto)                 |
| user       | varchar(255) | Username ผู้สร้างโพสต์ (FK → users) |

### users

| Column     | Type         | Description                 |
| ---------- | ------------ | --------------------------- |
| id         | int          | Primary key, auto-increment |
| username   | varchar(50)  | ชื่อผู้ใช้งาน (unique)      |
| avatar_url | varchar(510) | URL รูปโปรไฟล์              |
| created_at | datetime     | เวลาที่สร้างบัญชี (auto)    |

![Tables and relations](image.png)
