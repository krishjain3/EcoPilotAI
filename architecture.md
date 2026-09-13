# EcoPilot AI Architecture

## Overview

EcoPilot AI is an autonomous AI-powered smart building energy optimization system.

The system continuously monitors building performance using EnergyPlus simulations, processes sizing and SQLite time-series data, and automatically adjusts HVAC setpoints and lighting schedules through an Ollama-hosted Qwen2.5 LLM decision engine orchestrated by a production-grade **Java 17 + Spring Boot 3** backend.

---

## Closed-Loop Workflow

```
React Dashboard
   ↓
Spring Boot REST API
   ↓
Services (EnergyPlusService, EnergyDataService, OptimizationService)
   ↓
EnergyPlus Subprocess Simulation
   ↓
Simulation Data (CSV & SQLite Output Parsing)
   ↓
Ollama / Qwen2.5 AI Decision Engine
   ↓
Optimization Decision (HVAC & Lighting recommendations)
   ↓
building.idf Modification (Cooling schedule setpoints)
   ↓
EnergyPlus Closed-Loop Re-simulation
   ↓
Results Comparison & Spring Data JPA Persistence
   ↓
React Dashboard
```

---

## Core Components

- **React Frontend**: Modern interactive dashboard displaying building metrics, energy trends, comfort status, and optimization triggers.
- **Java 17 + Spring Boot 3 Backend**:
  - `BuildingController`: REST API for status, results, and simulation execution.
  - `OptimizationController`: REST API for AI decision triggers.
  - `EnergyPlusService`: External process wrapper for executing EnergyPlus simulations.
  - `EnergyDataService` & `SqliteHelper`: CSV & SQLite JDBC output data parser.
  - `IdfModifierService`: Safe setpoint modification in `building.idf`.
  - `OllamaClient` & `LlmService`: Communication with Ollama HTTP API (`qwen2.5:1.5b`) for structured JSON optimization recommendations.
  - `SimulationRun` & `OptimizationRecord`: Database persistence via Spring Data JPA.
- **EnergyPlus Simulation Engine**: Physics-based building energy simulation engine.
- **Ollama / Qwen2.5**: Local open-source LLM serving as the AI decision engine.

---

## Objective

Reduce total building energy consumption while maintaining occupant thermal comfort.