from pathlib import Path

import numpy as np
import pandas as pd


OUTPUT_DIR = Path(__file__).parent / "data"


def make_dataset(size: int, seed: int) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    hb = np.clip(rng.normal(13.0, 2.0, size), 6.0, 18.0)
    red = np.clip(33.0 + (hb - 13.0) * 0.9 + rng.normal(0, 1.0, size), 25, 42)
    green = np.clip(34.0 - (hb - 13.0) * 0.35 + rng.normal(0, 0.8, size), 27, 40)
    blue = 100.0 - red - green
    return pd.DataFrame(
        {
            "Record ID": [f"SYN-{i:04d}" for i in range(1, size + 1)],
            "%Red Pixel": red.round(3),
            "%Green pixel": green.round(3),
            "%Blue pixel": blue.round(3),
            "Hb": hb.round(2),
            "Data provenance": [
                "synthetic; not a real person or clinical measurement"
            ]
            * size,
        }
    )


def main() -> None:
    OUTPUT_DIR.mkdir(exist_ok=True)
    for size in (500, 750, 1000):
        path = OUTPUT_DIR / f"synthetic_demo_{size}.csv"
        make_dataset(size, 20261202 + size).to_csv(path, index=False)
        print(f"Created {path} with {size} synthetic records")


if __name__ == "__main__":
    main()
