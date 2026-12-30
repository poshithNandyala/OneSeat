"""Recompute a workshop simulation from a pinned public, anonymized survey.
Run from project root. No raw responses or identifiers are written to disk.
"""
from csv import DictReader
from io import StringIO
from json import dumps
from subprocess import run
from urllib.request import urlopen

SOURCE = ("https://raw.githubusercontent.com/Fair-and-Explainable-Decision-Making/"
          "course-allocation-data/2c1143e1b737aafeebb751f6e2f9bf3815998beb/resources/survey_data.csv")
with urlopen(SOURCE, timeout=45) as response:
    reader = DictReader(StringIO(response.read().decode("utf-8-sig")))
    availability = []
    for row in reader:
        if row["Finished"] != "1":
            continue
        windows = []
        for hour in range(1,12):
            days = row["5#1_"+str(hour)].strip()
            selected = set(days.split(",")) if days else set()
            assert selected.issubset({"1","2","3","4","5"})
            windows.append([int(str(i) in selected) for i in range(1,6)])
        availability.append(windows)
assert len(availability)==702
run(["node","research/simulate.mjs"], input=dumps(availability),text=True,check=True)
