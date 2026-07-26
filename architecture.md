# EcoPilot AI Architecture

## Overview

EcoPilot AI is an autonomous AI-powered smart building optimization system.

The system continuously monitors building performance using EnergyPlus and automatically adjusts HVAC and lighting settings through an LLM-driven decision engine.

---

## Workflow

EnergyPlus

↓

Simulation Results

↓

Python Controller

↓

LLM (Ollama)

↓

Optimization Decisions

↓

Update Building Parameters

↓

EnergyPlus

↓

Dashboard

---

## Components

- EnergyPlus Simulation
- Python Controller
- Ollama (Qwen2.5)
- Streamlit Dashboard
- Reporting Module

---

## Objective

Reduce total building energy consumption while maintaining thermal comfort.