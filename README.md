# EcoPilot AI

Autonomous AI-powered Smart Building Energy Optimization using Java 17, Spring Boot 3, EnergyPlus, and Ollama (Qwen2.5).

## Features

- **Closed-Loop Optimization**: Autonomous cycle of simulation → AI decision → parameter update → re-simulation → analysis.
- **EnergyPlus Simulation Engine**: Real-time process execution and result parsing (CSV & SQLite JDBC).
- **Ollama / Qwen2.5 AI Engine**: Structured LLM decision engine for HVAC setpoint and lighting control strategies.
- **Spring Data JPA Persistence**: Automatic tracking of simulation runs and AI optimization records.
- **Interactive React Dashboard**: Real-time time-series charts, energy consumption metrics, and comfort monitoring.

## Tech Stack

- **Backend**: Java 17 LTS, Spring Boot 3.x, Spring Data JPA, Spring Web, Jackson, Lombok, SQLite JDBC, H2 / PostgreSQL, Springdoc OpenAPI (Swagger UI)
- **Simulation**: EnergyPlus
- **AI / LLM**: Ollama, Qwen2.5 (1.5B)
- **Frontend**: React, TypeScript, Vite, Recharts, Lucide Icons, Axios

## Workflow

```
Simulation → AI Analysis (Qwen2.5) → Parameter Update (IDF) → Re-simulation → Results
```

## Running the Application

### 1. Start Spring Boot Backend
```bash
cd backend
mvn spring-boot:run
```
*Backend runs on `http://localhost:8000`. Access Swagger UI at `http://localhost:8000/swagger-ui.html`.*

### 2. Start React Frontend
```bash
cd frontend
npm run dev
```
*Frontend runs on `http://localhost:5173`.*

## License

MIT