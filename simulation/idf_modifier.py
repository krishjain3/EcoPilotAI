import re
from pathlib import Path


def update_cooling_schedule(idf_path: Path, new_setpoint: float):
    """
    Updates the Clg-SetP-Sch cooling schedule in the EnergyPlus IDF.
    Only replaces the occupied cooling setpoints (23.9°C).
    """

    lines = idf_path.read_text(encoding="utf-8").splitlines()

    updated = []

    inside_schedule = False

    for line in lines:

        # Start of Cooling Schedule
        if "Schedule:Compact," in line:
            inside_schedule = False

        if "Clg-SetP-Sch," in line:
            inside_schedule = True

        if inside_schedule:

            # Replace occupied cooling values only
            line = re.sub(
                r"Until:\s*24:00,\s*23\.9",
                f"Until: 24:00,{new_setpoint}",
                line
            )

            line = re.sub(
                r"Until:\s*20:00,\s*23\.9",
                f"Until: 20:00,{new_setpoint}",
                line
            )

        updated.append(line)

    idf_path.write_text(
        "\n".join(updated),
        encoding="utf-8"
    )

    print(f"Cooling schedule updated to {new_setpoint}°C")