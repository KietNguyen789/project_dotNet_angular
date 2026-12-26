"""Validate a survey DataFrame against the pydantic tables in models.py.

Input : DataFrame of one survey year (e.g. from loader.load_results) and that year.
Output: for every table, (valid_records, invalid_records) held in memory.
        valid_records   -> list of pydantic model instances
        invalid_records -> list of {"ResponseId", "errors"} dicts (why a row was rejected)
Nothing is written to disk here.
"""

import pandas as pd
from pydantic import BaseModel, ValidationError

from .models import (
    CompensationTable,
    ExperienceTable,
    KnowledgeTable,
    SoftSkillsTable,
)

# Table name -> model. Add a new table here and it is validated automatically.
SURVEY_TABLES: dict[str, type[BaseModel]] = {
    "compensation": CompensationTable,
    "experience": ExperienceTable,
    "knowledge": KnowledgeTable,
    "soft_skills": SoftSkillsTable,
}


def _format_errors(ex: ValidationError) -> list[str]:
    return [
        f"{'.'.join(str(objPart) for objPart in hshError['loc'])}: {hshError['msg']}"
        for hshError in ex.errors()
    ]


def validate_table(
    dfData: pd.DataFrame,
    clsModel: type[BaseModel],
    intYear: int,
) -> tuple[list[BaseModel], list[dict]]:
    """Validate every row of dfData against one model.

    Only the columns the model declares are read; a column missing from dfData
    is treated as empty. SurveyYear is not a CSV column, so it is filled from intYear.
    """
    arrFields = [strField for strField in clsModel.model_fields if strField != "SurveyYear"]
    dfSub = dfData.reindex(columns=arrFields)

    # pandas uses NaN for "empty", which pydantic rejects for str fields -> use None.
    dfSub = dfSub.astype(object).where(dfSub.notna(), None)
    dfSub["SurveyYear"] = intYear

    arrValid: list[BaseModel] = []
    arrInvalid: list[dict] = []
    for hshRow in dfSub.to_dict("records"):
        try:
            arrValid.append(clsModel.model_validate(hshRow))
        except ValidationError as ex:
            arrInvalid.append(
                {"ResponseId": hshRow.get("ResponseId"), "errors": _format_errors(ex)}
            )
    return arrValid, arrInvalid


def validate_survey(
    dfData: pd.DataFrame,
    intYear: int,
) -> dict[str, tuple[list[BaseModel], list[dict]]]:
    """Validate dfData against every table in SURVEY_TABLES.

    Returns {table_name: (valid_records, invalid_records)}.
    """
    return {
        strName: validate_table(dfData, clsModel, intYear)
        for strName, clsModel in SURVEY_TABLES.items()
    }
