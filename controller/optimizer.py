import json
from datetime import datetime

import ollama

from config import LLM_MODEL


def optimize(df):
    """
    AI-powered Building Energy Optimizer
    Uses EnergyPlus simulation results with Ollama (Qwen 2.5)
    """

    # =====================================================
    # TEMPERATURE METRICS
    # =====================================================

    temp_cols = [c for c in df.columns if "Temperature [C]" in c]

    if temp_cols:
        avg_temp = round(df[temp_cols].mean().mean(), 2)
        max_temp = round(df[temp_cols].max().max(), 2)
        min_temp = round(df[temp_cols].min().min(), 2)
    else:
        avg_temp = 0
        max_temp = 0
        min_temp = 0

    # =====================================================
    # HEATING LOAD
    # =====================================================

    heat_cols = [
        c for c in df.columns
        if "Des Heat Load [W]" in c
    ]

    heating_load = (
        round(df[heat_cols].sum().sum(), 2)
        if heat_cols else 0
    )

    # =====================================================
    # COOLING LOAD
    # =====================================================

    cool_cols = [
        c for c in df.columns
        if "Des Sens Cool Load [W]" in c
    ]

    cooling_load = (
        round(df[cool_cols].sum().sum(), 2)
        if cool_cols else 0
    )

    # =====================================================
    # TOTAL HVAC ENERGY
    # =====================================================

    total_energy = round(
        (heating_load + cooling_load) / 1000,
        2,
    )

    # =====================================================
    # PEAK COOLING ZONE
    # =====================================================

    peak_zone = "Unknown"
    peak_value = 0

    for col in cool_cols:
        value = df[col].max()

        if value > peak_value:
            peak_value = value
            peak_zone = col.split(":")[0]

    # =====================================================
    # BUILDING HEALTH
    # =====================================================

    if avg_temp <= 23:
        comfort_status = "Comfortable"
    elif avg_temp <= 26:
        comfort_status = "Warm"
    else:
        comfort_status = "Hot"

    simulation_time = datetime.now().strftime("%H:%M")

    # =====================================================
    # AI PROMPT
    # =====================================================

    prompt = f"""
You are EcoPilotAI.

You are an expert Building Energy Management System.

Analyse the EnergyPlus simulation results below and recommend the best energy optimisation strategy.

Simulation Summary

Current Time: {simulation_time}

Average Indoor Temperature: {avg_temp} °C
Maximum Indoor Temperature: {max_temp} °C
Minimum Indoor Temperature: {min_temp} °C

Heating Load: {heating_load} W
Cooling Load: {cooling_load} W

Total HVAC Energy: {total_energy} kWh

Peak Cooling Zone: {peak_zone}

Comfort Status: {comfort_status}

Objectives

1. Reduce HVAC energy.
2. Maintain occupant comfort.
3. Recommend Cooling Setpoint.
4. Recommend HVAC mode.
5. Recommend Lighting strategy.
6. Estimate Energy Saving.
7. Explain the recommendation.

Lighting MUST be one of:

- Keep Current
- Reduce to 90%
- Reduce to 80%
- Reduce to 70%
- Increase to 90%

HVAC MUST be one of:

- Cooling
- Heating
- Ventilation
- Eco Mode
- Keep Current

Return ONLY valid JSON.

Return EXACTLY this format:

{{
    "Cooling Setpoint":"",
    "HVAC":"",
    "Lighting":"",
    "Estimated Energy Saving":"",
    "Reason":""
}}

Do NOT return markdown.

Do NOT return explanation outside JSON.
"""

    try:

        response = ollama.chat(
            model=LLM_MODEL,
            messages=[
                {
                    "role": "user",
                    "content": prompt,
                }
            ],
        )

        answer = response["message"]["content"]

        answer = (
            answer.replace("```json", "")
            .replace("```", "")
            .strip()
        )

        result = json.loads(answer)

        # =====================================================
        # FALLBACK VALUES
        # =====================================================

                # =====================================================
        # FALLBACK VALUES
        # =====================================================

        # Cooling Setpoint
        cooling = str(result.get("Cooling Setpoint", "")).strip()

        if cooling == "" or cooling.lower() == "data unavailable":
            if avg_temp > 25:
                result["Cooling Setpoint"] = "23°C"
            elif avg_temp > 23:
                result["Cooling Setpoint"] = "24°C"
            else:
                result["Cooling Setpoint"] = "Keep Current"

        # HVAC
        hvac = str(result.get("HVAC", "")).strip().lower()

        if hvac in ["", "data unavailable", "unknown", "n/a"]:
            if avg_temp > 25:
                result["HVAC"] = "Cooling"
            elif avg_temp < 21:
                result["HVAC"] = "Heating"
            else:
                result["HVAC"] = "Keep Current"

        # Lighting
        lighting = str(result.get("Lighting", "")).strip().lower()

        if lighting in ["", "data unavailable", "unknown", "n/a"]:
            if avg_temp > 25:
                result["Lighting"] = "Reduce to 80%"
            elif avg_temp > 23:
                result["Lighting"] = "Reduce to 90%"
            else:
                result["Lighting"] = "Keep Current"

        # Estimated Energy Saving
        saving = str(result.get("Estimated Energy Saving", "")).strip()

        if saving == "" or saving.lower() == "unknown":
            if cooling_load > heating_load:
                result["Estimated Energy Saving"] = "15%"
            else:
                result["Estimated Energy Saving"] = "10%"

        # Reason
        reason = str(result.get("Reason", "")).strip()

        if reason == "":
            result["Reason"] = (
                "AI recommends adjusting HVAC and lighting settings while maintaining occupant comfort."
            )

        return result

    except Exception as e:

        print("Optimizer Error:", e)

        return {
            "Cooling Setpoint": "Keep Current",
            "HVAC": "Keep Current",
            "Lighting": "Keep Current",
            "Estimated Energy Saving": "10%",
            "Reason": f"LLM Error: {str(e)}",
        }


if __name__ == "__main__":

    from simulation.parser import load_simulation_results

    df = load_simulation_results()

    result = optimize(df)

    print(result)