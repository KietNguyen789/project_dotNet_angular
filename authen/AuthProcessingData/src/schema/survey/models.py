from typing import Optional, Any
from pydantic import BaseModel, ConfigDict, create_model


class BaseSurveyKey(BaseModel):
    model_config = ConfigDict(extra="ignore")
    ResponseId: int
    SurveyYear: int

def build_survey_model(
    model_name: str,
    columns: dict[str, tuple[Any, Any]],  # {tên_cột: (kiểu_dữ_liệu, giá_trị_mặc_định)}
    base_model: type[BaseModel] = BaseSurveyKey,
    config: ConfigDict | None = None,
) -> type[BaseModel]:
    kwargs: dict[str, Any] = {
        "__base__": base_model,
    }
    if config is not None:
        kwargs["__config__"] = config

    # create_model nhận các cặp field_name=(annotation, default) qua **kwargs
    return create_model(model_name, **kwargs, **columns)

class CompensationTable(BaseSurveyKey):
    ConvertedCompYearly: Optional[float] = None
    Compensation: Optional[float] = None
    Currency: Optional[str] = None
    Country: Optional[str] = None
    PurchasePower: Optional[str] = None
    Employment: Optional[str] = None
    OrgSize: Optional[str] = None
    Industry: Optional[str] = None


class ExperienceTable(BaseSurveyKey):
    WorkExp: Optional[float] = None
    YearsCode: Optional[float] = None
    Role: Optional[str] = None
    ICorPM: Optional[str] = None
    WorkSetting: Optional[str] = None


class KnowledgeTable(BaseSurveyKey):
    Education: Optional[str] = None
    LearnCodeHow: Optional[str] = None
    LanguagesHaveWorkedWith: Optional[str] = None
    DatabasesHaveWorkedWith: Optional[str] = None
    CloudPlatHaveWorkedWith: Optional[str] = None
    WebFrameworkHaveWorkedWith: Optional[str] = None
    LLMHaveWorkedWith: Optional[str] = None
    AICodeAgentHaveWorkedWith: Optional[str] = None


class SoftSkillsTable(BaseSurveyKey):
    JobSat: Optional[float] = None
    KnowAgentDelegate: Optional[str] = None
    KnowAgentTrust: Optional[str] = None
    ContextProblems: Optional[str] = None
    ContextWork: Optional[str] = None
    CommunitySkills: Optional[str] = None

