import pandas as pd
from config import OUTPUT_DIR


def load_simulation_results():
    """
    Reads the EnergyPlus sizing CSV.
    """

    csv_file = OUTPUT_DIR / "eplusspsz.csv"

    if not csv_file.exists():
        raise FileNotFoundError(f"{csv_file} not found")

    df = pd.read_csv(csv_file)

    return df


if __name__ == "__main__":

    df = load_simulation_results()

    for col in df.columns:
        print(col)