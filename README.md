# PulseWatch

PulseWatch is a self hosted uptime monitoring platform designed to track the availability and performance of websites and HTTP endpoints.

It continuously checks configured monitors, records response times and availability, and provides a dashboard for viewing health status, check history, and uptime statistics.

Beyond monitoring, PulseWatch explores the engineering challenges behind reliable distributed systems. It uses asynchronous job processing, Redis distributed locks, fencing tokens, and the Transactional Outbox pattern to coordinate monitoring work and protect against stale worker execution.

The project was built to explore how background processing, concurrency control, and reliable event delivery work together in a practical distributed application.

## System Architecture

```mermaid
flowchart TD
    A[Next.js Dashboard] --> B[Express API]
    B --> C[(PostgreSQL)]
    C --> D[Transactional Outbox]
    D --> E[Outbox Processor]
    E --> F[Redis and BullMQ]
    F --> G[Monitor Worker]
    G --> H[Redis Distributed Lock]
    G --> I[HTTP Health Check]
    G --> J[(PostgreSQL)]
    J --> A
```

## Core Functionality

- Create, update, pause, resume, and delete monitors.
- Perform scheduled HTTP health checks.
- Track monitor status and response times.
- View check history and uptime statistics across 24 hour, 7 day, and 30 day periods.
- Process monitoring jobs asynchronously using BullMQ and Redis.
- Protect concurrent monitor execution with distributed locks and fencing tokens.
- Reliably record monitor creation events using the Transactional Outbox pattern.

## Core Engineering Concepts

### Asynchronous Job Processing

BullMQ and Redis handle monitoring jobs outside the API request lifecycle. The worker processes scheduled checks independently of the API server.

### Distributed Locking

Redis provides per-monitor distributed locks with a 10 second lease. Atomic Lua scripts handle lock acquisition, renewal, and release.

Lock renewal and release verify the lock owner's unique token, preventing one worker from modifying another worker's lock.

### Fencing Tokens

Each lock acquisition attempt increments a Redis-backed fencing counter. Successful acquisitions receive monotonically increasing tokens.

Before saving a check, a database transaction conditionally updates the monitor only when the worker's token is newer than the last accepted token.

The monitor update and check insertion happen atomically, preventing stale workers from overwriting newer results.

#### Stale Worker Protection

```mermaid
flowchart TD
    A[Worker A receives token 41] --> B[Worker A starts slow check]
    C[Worker B receives token 42] --> D[Worker B finishes check]
    D --> E[Database accepts token 42]
    B --> F[Worker A finishes check]
    F --> G{Is 41 greater than stored token 42?}
    G -->|No| H[Discard stale result]
    G -->|Yes| I[Accept result]
```

### Transactional Outbox

Monitor creation and its corresponding Outbox event are committed in the same database transaction.

A separate processor retrieves pending events and publishes monitoring jobs to BullMQ. Successfully processed events are marked as processed. Failed events retain their error details and increment their retry attempt count.

### Database and Persistence

PostgreSQL stores monitor records, health check history, and Outbox events. Prisma provides database access and transaction management.

## Technology Stack

| Layer             | Technology                   |
| ----------------- | ---------------------------- |
| Frontend          | Next.js, React, TypeScript   |
| Styling           | Tailwind CSS                 |
| Backend           | Node.js, Express, TypeScript |
| Database          | PostgreSQL                   |
| ORM               | Prisma 7.10.0                |
| Queue             | BullMQ                       |
| Cache and Locking | Redis                        |
| Testing           | Vitest, Supertest            |

## Project Structure

```text
pulsewatch/
├── client/       # Next.js frontend
├── server/       # Express backend and monitoring worker
└── README.md
```

## Local Development

### Prerequisites

- Node.js
- pnpm
- PostgreSQL
- Redis

### Configuration

Configure the frontend API URL in `client/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

Configure the backend environment variables using the server environment configuration.

### Run the Application

1. Start PostgreSQL and Redis.
2. Install project dependencies using pnpm.
3. Apply Prisma database migrations.
4. Start the backend API server.
5. Start the monitoring worker in a separate terminal.
6. Start the Next.js frontend.

Use the development scripts defined in the respective package files to start each process.

## Testing

The backend includes automated tests using Vitest and Supertest.

## Author

**Jay Vaja**

GitHub: [@JayVaja345](https://github.com/JayVaja345)
