import pandas as pd
import re


def fill_missing(dfData)  -> pd.DataFrame:
    dfResult = dfData.copy()
    for col in dfResult.columns:
        if not dfResult[col].isna().any():
                continue
        
        if pd.api.types.is_numeric_dtype(dfResult[col]):
                # Điền bằng median (hoặc mean() / 0) cho cột số
                numFill = dfResult[col].median()
                if pd.notna(numFill):
                    dfResult[col] = dfResult[col].fillna(numFill)
        elif pd.api.types.is_datetime64_any_dtype(dfResult[col]):
            # Cách 1: giữ nguyên NaT (an toàn nhất nếu không muốn bịa ngày)
            continue
            # Cách 2: nếu muốn điền, pandas hỗ trợ .median() cho datetime64:
            # dtFill = dfResult[col].median()
            # if pd.notna(dtFill):
            #     dfResult[col] = dfResult[col].fillna(dtFill)
        else:
                # Điền bằng giá trị xuất hiện nhiều nhất (mode) hoặc "Unknown" cho cột chuỗi/phân loại
                objMode = dfResult[col].mode(dropna=True)
                strFill = objMode.iloc[0] if not objMode.empty else "Unknown"
                dfResult[col] = dfResult[col].fillna(strFill)
    return dfResult
          

def remove_column_with_little_data(dfData: pd.DataFrame, ratio) -> pd.DataFrame:
    """Bỏ các cột thiếu quá nhiều dữ liệu.

    ratio: ngưỡng tỉ lệ giá trị thiếu, trong khoảng 0..1.
        - ratio = 0.6  -> bỏ cột nào thiếu hơn 60% số dòng
                          (cột chỉ được giữ khi có ít nhất 40% giá trị).
        - ratio = 0    -> chỉ giữ cột không thiếu giá trị nào.
        - ratio = 1    -> giữ tất cả các cột.
    Không sửa dfData gốc; trả về DataFrame mới.
    """
    dblRatio = float(ratio)
    if not 0.0 <= dblRatio <= 1.0:
        raise ValueError(f"ratio phải nằm trong khoảng 0..1, nhận được {ratio!r}")

    # Không có dòng nào thì chưa đủ dữ liệu để đánh giá cột nào.
    if dfData.shape[0] == 0 or dfData.shape[1] == 0:
        return dfData.copy()

    objMissingShare = dfData.isna().mean()
    arrKeepColumns = objMissingShare[objMissingShare <= dblRatio].index.tolist()
    return dfData.loc[:, arrKeepColumns].copy()

    
     