"""Loader for the raw Stack Overflow survey archive (data/raw/archive/<year>/).

Input : files under data/raw/archive/<year>/ (results CSV, schema CSV, json/*.json)
Output: pandas DataFrames / dicts held in memory. Nothing is written to disk here.
"""

import json
from pathlib import Path

import pandas as pd
import re

# <project>/data/raw/archive  (this file lives in <project>/src/ingestion/)
RAW_ARCHIVE_DIR = Path(__file__).resolve().parents[2] / "data" / "raw" / "archive"

# Files are named differently in 2026 than in earlier years.
_RESULTS_FILE_NAMES = ("results.csv", "survey_results_public.csv")
_SCHEMA_FILE_NAMES = ("schema.csv", "survey_results_schema.csv")

# utf-8-sig reads files with or without a BOM; cp1252 is a fallback for old files.
_ENCODINGS = ("utf-8-sig", "cp1252")


def _year_dir(intYear: int) -> Path:
    objDir = RAW_ARCHIVE_DIR / str(intYear)
    if not objDir.is_dir():
        raise FileNotFoundError(f"No archive folder for year {intYear}: {objDir}")
    return objDir


def _find_file(intYear: int, arrNames: tuple[str, ...]) -> Path:
    objDir = _year_dir(intYear)
    for strName in arrNames:
        objPath = objDir / strName
        if objPath.is_file():
            return objPath
    raise FileNotFoundError(f"None of {arrNames} found in {objDir}")


def _read_csv(objPath: Path, **hshOptions) -> pd.DataFrame:
    objLastError: Exception | None = None
    for strEncoding in _ENCODINGS:
        try:
            return pd.read_csv(objPath, encoding=strEncoding, **hshOptions)
        except UnicodeDecodeError as ex:
            objLastError = ex
    raise objLastError  # type: ignore[misc]


def get_available_years() -> list[int]:
    """Years that have a folder in data/raw/archive, ascending."""
    return sorted(
        int(objDir.name)
        for objDir in RAW_ARCHIVE_DIR.iterdir()
        if objDir.is_dir() and objDir.name.isdigit()
    )


def get_results_path(intYear: int) -> Path:
    return _find_file(intYear, _RESULTS_FILE_NAMES)


def get_schema_path(intYear: int) -> Path | None:
    """Schema CSV path, or None for years that have none (2011-2015)."""
    try:
        return _find_file(intYear, _SCHEMA_FILE_NAMES)
    except FileNotFoundError:
        return None


def load_results(
    intYear: int,
    arrColumns: list[str] | None = None,
    intRows: int | None = None,
    hshFilterConditions: dict[str, list[str]] | None = None,
) -> pd.DataFrame:
    """Load the survey responses of one year.

    arrColumns: keep only these columns (saves memory; the files are large).
    intRows:    read only the first N rows (handy for quick tests).
    hshFilterConditions: {column: [texts]}; drops rows whose value in that column
        contains ANY of the texts (case-insensitive, partial match). Rows with an
        empty value are kept. The filter columns must be included in arrColumns
        when arrColumns is given.
    """
    df = _read_csv(
        get_results_path(intYear),
        usecols=arrColumns,
        nrows=intRows,
        low_memory=False,
    )

    # Drop the rows whose value in each column contains any of the given texts.
    for strColumn, arrValues in (hshFilterConditions or {}).items():
        if not arrValues:  # empty pattern would match (and drop) every row
            continue
        strPattern = "|".join(map(re.escape, arrValues))
        df = df[~df[strColumn].str.contains(strPattern, case=False, na=False, regex=True)]

    return df


def load_schema(intYear: int) -> pd.DataFrame | None:
    """Question/column descriptions of one year, or None if the year has no schema."""
    objPath = get_schema_path(intYear)
    return None if objPath is None else _read_csv(objPath)


def list_json_files(intYear: int) -> list[str]:
    objDir = _year_dir(intYear) / "json"
    return sorted(objFile.name for objFile in objDir.glob("*.json")) if objDir.is_dir() else []


def load_json(intYear: int, strName: str) -> dict | list:
    """Load one aggregated json report, e.g. load_json(2026, "technology")."""
    strFile = strName if strName.endswith(".json") else f"{strName}.json"
    objPath = _year_dir(intYear) / "json" / strFile
    if not objPath.is_file():
        raise FileNotFoundError(f"{objPath} not found. Available: {list_json_files(intYear)}")
    with objPath.open(encoding="utf-8-sig") as objFile:
        return json.load(objFile)
