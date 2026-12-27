# PrintTogether

PrintTogether is a production-minded online printing platform designed as a modular monolith.

- **Version 1.0** is operated by our family using our own home printer.
- **Version 2.0** (documented in [docs/PROJECT_ARCHITECTURE.md](docs/PROJECT_ARCHITECTURE.md)) will evolve into a local nearby-printer partner marketplace supporting multiple printer providers, partner-specific pricing, service areas, and commissions.

> **Status:** Phase 1 — Project Foundation. Authentication, payments, PDF uploads, and order management are not yet implemented.

## Technology Stack

### Backend (`backend/`)
- Java 21 (targeted via Maven compiler release)
- Spring Boot 3.5.0
- Maven
- MySQL 8.4
- Spring Web, Spring Data JPA, Spring Security (foundation only), Spring Validation, Spring Boot Actuator
- Flyway (with MySQL support)
- JUnit 5, Mockito, MockMvc (with H2 for the `test` profile)

### Frontend (`frontend/`)
- React 19
- TypeScript
- Vite
- Tailwind CSS v4
- React Router v7

## Repository Structure

```text
printTogether/
├── backend/                  # Spring Boot modular monolith (com.printtogether)
│   ├── src/main/java/com/printtogether/
│   │   ├── config/
│   │   ├── controller/
│   │   ├── dto/
│   │   ├── entity/
│   │   ├── exception/
│   │   ├── payment/
│   │   ├── repository/
│   │   ├── security/
│   │   ├── service/
│   │   └── storage/
│   ├── src/main/resources/
│   │   ├── db/migration/     # Flyway SQL migrations (V1__baseline.sql)
│   │   ├── application.yml
│   │   ├── application-dev.yml
│   │   └── application-test.yml
│   ├── src/test/java/
│   ├── .env.example
│   └── pom.xml
├── frontend/                 # React + TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/
│   │   └── pages/
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── docs/
│   └── PROJECT_ARCHITECTURE.md
├── .gitignore
└── README.md
```

## Prerequisites

- **JDK 21+** (Java 21 target bytecode)
- **Apache Maven 3.9+**
- **Node.js 20+** and **npm 10+**
- **MySQL 8.4** (required for running the `dev` profile)

## MySQL Configuration

Create the database and a dedicated user in MySQL 8.4:

```sql
CREATE DATABASE printtogether CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'printtogether_user'@'localhost' IDENTIFIED BY '<strong-password>';
GRANT ALL PRIVILEGES ON printtogether.* TO 'printtogether_user'@'localhost';
FLUSH PRIVILEGES;
```

## Environment Variables

Copy `backend/.env.example` or set these environment variables in your shell/IDE before starting the backend with the `dev` profile. **Never hardcode or commit real credentials.**

```env
SPRING_PROFILES_ACTIVE=dev
SERVER_PORT=8080

DB_HOST=localhost
DB_PORT=3306
DB_NAME=printtogether
DB_USERNAME=your_mysql_username
DB_PASSWORD=your_mysql_password

# Optional full JDBC URL override:
# DB_URL=jdbc:mysql://localhost:3306/printtogether?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
```

PowerShell example:

```powershell
$env:SPRING_PROFILES_ACTIVE="dev"
$env:DB_HOST="localhost"
$env:DB_PORT="3306"
$env:DB_NAME="printtogether"
$env:DB_USERNAME="your_mysql_username"
$env:DB_PASSWORD="your_mysql_password"
```

## Backend Setup & Run

```powershell
cd backend
mvn spring-boot:run
```

If `mvn` is not on your `PATH`, invoke it using its full path (for example `C:\tools\apache-maven-3.9.6\bin\mvn.cmd`).

Health check endpoint:

```http
GET http://localhost:8080/api/health
```

Response:

```json
{
  "application": "PrintTogether",
  "status": "UP"
}
```

## Frontend Setup & Run

```powershell
cd frontend
npm install
npm run dev
```

The development server runs at `http://localhost:5173` and proxies `/api` requests to `http://localhost:8080`.

To build for production:

```powershell
npm run build
```

## Running Tests

### Backend Tests

Backend tests use the `test` profile with an in-memory H2 database (MySQL compatibility mode) and do not require a running MySQL server:

```powershell
cd backend
mvn test
```

### Frontend Build Check

```powershell
cd frontend
npm run build
```

## Documentation

- [Project Architecture & Version 2.0 Roadmap](docs/PROJECT_ARCHITECTURE.md)
