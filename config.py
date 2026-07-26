from pathlib import Path

# ===========================
# Project Configuration
# ===========================

PROJECT_NAME = "EcoPilot AI"
VERSION = "1.0"

# Root Directory
BASE_DIR = Path(__file__).resolve().parent

# Folder Paths
ENERGYPLUS_DIR = BASE_DIR / "energyplus"
OUTPUT_DIR = BASE_DIR / "outputs"
REPORT_DIR = BASE_DIR / "reports"
DOCS_DIR = BASE_DIR / "docs"
# EnergyPlus Installation
ENERGYPLUS_PATH = r"C:\EnergyPlusV26-1-0"

# EnergyPlus Files
IDF_FILE = ENERGYPLUS_DIR / "building.idf"
WEATHER_FILE = ENERGYPLUS_DIR / "weather.epw"

# Simulation Settings
SIMULATION_ITERATIONS = 5

# AI Settings
LLM_MODEL = "qwen2.5:1.5b"

# Comfort Limits
MIN_TEMP = 22
MAX_TEMP = 26

# Dashboard
HOST = "localhost"
PORT = 8501