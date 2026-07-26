import subprocess
from pathlib import Path
from config import IDF_FILE, WEATHER_FILE, OUTPUT_DIR

# -------------------------------------------------------
# Update this path if your EnergyPlus installation differs
# -------------------------------------------------------
ENERGYPLUS_EXE = Path(r"C:\EnergyPlusV26-1-0\energyplus.exe")


def run_simulation():
    """
    Runs an EnergyPlus simulation and stores results
    inside the outputs folder.
    """

    OUTPUT_DIR.mkdir(exist_ok=True)

    command = [
        str(ENERGYPLUS_EXE),
        "-w",
        str(WEATHER_FILE),
        "-d",
        str(OUTPUT_DIR),
        str(IDF_FILE)
    ]

    try:
        print("Starting EnergyPlus Simulation...")

        result = subprocess.run(
            command,
            capture_output=True,
            text=True
        )

        if result.returncode == 0:
            print("Simulation completed successfully.")
            return True

        else:
            print("Simulation failed.")
            print(result.stderr)
            return False

    except Exception as e:
        print("Error:", e)
        return False


if __name__ == "__main__":
    run_simulation()