# PulseWatch

**A distributed uptime monitoring system built with Node.js, Redis, BullMQ, PostgreSQL and TypeScript.**

PulseWatch monitors website availability through asynchronous background workers. Its backend focuses on reliable job execution, distributed coordination, concurrency control and persistent monitoring history.

## Architecture

```text
                 Next.js Client
                      |
                      v
                 Express API
                      |
             +--------+--------+
             |                 |
             v                 v
         PostgreSQL          Redis
          (Prisma)           (BullMQ)
             |                 |
             |                 v
             |          Monitoring Worker
             |                 |
             |          Distributed Lock
             |                 |
             |          HTTP Health Check
             |                 |
             +<----------------+
                  Persist Results

              Outbox Processor
                     |
                     v
                  Redis
```

## Core Engineering

### 1. Asynchronous Job Processing

- Redis and BullMQ manage background monitoring jobs.
- API operations are separated from monitor execution.
- Dedicated worker processes execute scheduled health checks.
- Monitoring results are persisted independently of API request handling.

### 2. Distributed Locking and Concurrency Control

- Redis based distributed locks coordinate monitor execution.
- Prevents overlapping execution across competing workers.
- Fencing tokens protect against stale workers performing outdated operations.
- Monotonically increasing tokens provide an execution ownership mechanism.

### 3. Reliable Event Processing

- Implements the Transactional Outbox pattern.
- A dedicated Outbox processor handles asynchronous event processing.
- Separates event creation from background event delivery.

### 4. Database and Persistence

- PostgreSQL for persistent application data.
- Prisma 7 for database access and schema management.
- Version controlled database migrations.
- Persistent monitor configurations and health check history.

## Technology Stack

| Layer        | Technology                      |
| ------------ | ------------------------------- |
| Frontend     | Next.js, React, TypeScript      |
| Backend      | Node.js, Express.js, TypeScript |
| Database     | PostgreSQL                      |
| ORM          | Prisma 7                        |
| Job Queue    | BullMQ                          |
| Coordination | Redis                           |
| Testing      | Vitest, Supertest               |

## Project Structure

```text
pulsewatch/
├── client/
│   ├── app/
│   ├── components/
│   └── lib/
│
├── server/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   └── src/
│       ├── config/
│       ├── lib/
│       ├── queue/
│       ├── routes/
│       ├── services/
│       ├── workers/
│       ├── server.ts
│       └── worker.ts
│
└── README.md
```

## Running Locally

### Prerequisites

- Node.js
- pnpm
- PostgreSQL
- Redis

### Setup

```bash
git clone https://github.com/JayVaja345/pulsewatch.git
cd pulsewatch
```

Install dependencies:

```bash
cd server
pnpm install

cd ../client
pnpm install
```

Configure environment variables in `server/.env` and `client/.env.local`.

Frontend API configuration:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

Start PostgreSQL and Redis, then start the API server, monitoring worker and Next.js development server using the scripts defined in their respective `package.json` files.

The local API runs on port `5000`.

## Testing

Backend tests are written using Vitest and Supertest.

The test suite covers API routes and monitor checking services.

---

**Jay Vaja** · [GitHub](https://github.com/JayVaja345)
