import pandas as pd
import re

def remove_outlier(df: pd.DataFrame) -> pd.DataFrame:
        dfResult = df.copy()
            # Remove outlier
        for col in dfResult.columns:
            if not dfResult[col].isna().any():
                            continue
            Q1, Q3 = dfResult[col].quantile([0.25, 0.75])
            IQR = Q3 - Q1
            dfResult = dfResult[dfResult[col].between(Q1 - 1.5*IQR, Q3 + 1.5*IQR)]
        return dfResult


