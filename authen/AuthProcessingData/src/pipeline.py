from src.ingestion.loader import load_results
from cleaning import remove_column_with_little_data, fill_missing, normialize_data, seprate_composite, remove_outlier, seprate_composite_tables
import pandas as pd

def cleanData(df: pd.DataFrame) -> None:
    df = remove_outlier(df)
    df = remove_column_with_little_data(df)
    df = fill_missing(df)
    df = seprate_composite(df)
    df = normialize_data(df)



def run():
    dictDf = {}
    for year in range(2021, 2027):
        dictDf[year] = load_results(year, intRows=5000)
        dictDf[year] = cleanData(dictDf[year])
        seprate_composite_tables(dictDf[year], "")
    