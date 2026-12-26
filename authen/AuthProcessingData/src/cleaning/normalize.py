import pandas as pd
import re

def normialize_data(dfData: pd.DataFrame) -> pd.DataFrame:
    """
    Chuẩn hóa dữ liệu:
    - Cột có giá trị tiền tệ ($, €, £, ¥, ₫, ...): chuẩn hóa về cùng ký hiệu $.
    - Cột thời gian (dtype object hoặc timedelta64[ns]): chuẩn hóa về đơn vị giờ (hours).
      Ví dụ: "2 ngày 3 giờ" -> 51.0, "5 giờ" -> 5.0.

    Args:
        dfData (pd.DataFrame): DataFrame đầu vào.

    Returns:
        pd.DataFrame: DataFrame đã được chuẩn hóa.
    """
    if dfData is None or dfData.empty:
        return dfData

    dfResult = dfData.copy()
    objCurrencyPattern = re.compile(r"[$€£¥₫₹]|USD|EUR|GBP|JPY|VND|VNĐ", re.IGNORECASE)

    for strCol in dfResult.columns:
        srCol = dfResult[strCol]

        # 1) Cột timedelta64[ns] -> quy đổi toàn bộ về giờ
        if pd.api.types.is_timedelta64_dtype(srCol):
            dfResult[strCol] = srCol.dt.total_seconds() / 3600.0
            continue

        # Chỉ xử lý tiếp các cột object
        if not pd.api.types.is_object_dtype(srCol):
            continue

        srSample = srCol.dropna()
        if srSample.empty:
            continue

        srSampleStr = srSample.astype(str).str.strip()
        srSampleStr = srSampleStr[srSampleStr != ""]
        if srSampleStr.empty:
            continue

        # 2) Cột tiền tệ -> chuẩn hóa về ký hiệu $
        bolIsCurrency = srSampleStr.str.contains(objCurrencyPattern, na=False).mean() > 0.5
        if bolIsCurrency:
            dfResult[strCol] = srCol.apply(_normalize_currency_to_usd_symbol)
            continue

        # 3) Cột thời gian dạng text (object) -> quy đổi về giờ
        bolIsTime = srSampleStr.apply(_is_time_text).mean() > 0.5
        if bolIsTime:
            dfResult[strCol] = srCol.apply(_normalize_time_to_hours)

    return dfResult


def _normalize_currency_to_usd_symbol(objValue):
    """Chuẩn hóa giá trị tiền tệ về dạng có ký hiệu $."""
    if pd.isna(objValue):
        return objValue

    strValue = str(objValue).strip()
    if strValue == "":
        return objValue

    # Xác định số âm
    bolNegative = False
    if strValue.startswith("(") and strValue.endswith(")"):
        bolNegative = True
        strValue = strValue[1:-1].strip()
    if "-" in strValue:
        bolNegative = True

    # Loại bỏ ký hiệu tiền tệ và chữ
    strNumber = re.sub(r"[$€£¥₫₹]|USD|EUR|GBP|JPY|VND|VNĐ", "", strValue, flags=re.IGNORECASE)
    strNumber = strNumber.strip().replace(" ", "")

    # Xử lý dấu phân cách nghìn/thập phân
    if "," in strNumber and "." in strNumber:
        if strNumber.rfind(",") > strNumber.rfind("."):
            # Định dạng kiểu EU: 1.234,56
            strNumber = strNumber.replace(".", "").replace(",", ".")
        else:
            # Định dạng kiểu US: 1,234.56
            strNumber = strNumber.replace(",", "")
    elif "," in strNumber:
        # Nếu có dạng 1,234,567 hoặc 1,234 -> dấu phân cách nghìn
        if re.fullmatch(r"-?\d{1,3}(,\d{3})+", strNumber):
            strNumber = strNumber.replace(",", "")
        else:
            # Ngược lại coi là dấu thập phân
            strNumber = strNumber.replace(",", ".")

    # Giữ lại chỉ số, dấu chấm và dấu trừ
    strNumber = re.sub(r"[^0-9.\-]", "", strNumber)
    if strNumber in ("", ".", "-", "-."):
        return objValue

    try:
        dblValue = float(strNumber)
    except ValueError:
        return objValue

    if bolNegative and dblValue > 0:
        dblValue = -dblValue

    # Trả về chuỗi chuẩn hóa với ký hiệu $
    if dblValue.is_integer():
        strResult = str(int(dblValue))
    else:
        strResult = f"{dblValue:.10g}"

    return f"-${strResult.lstrip('-')}" if dblValue < 0 else f"${strResult}"


def _is_time_text(objValue) -> bool:
    """Kiểm tra một giá trị có phải chuỗi biểu diễn thời gian hay không."""
    if pd.isna(objValue):
        return False

    strValue = str(objValue).strip().lower()
    if strValue == "":
        return False

    # Nhận diện các đơn vị thời gian phổ biến (tiếng Việt và tiếng Anh)
    objTimePattern = re.compile(
        r"\d+(?:[.,]\d+)?\s*"
        r"(?:ngày|ngay|giờ|gio|phút|phut|giây|giay|"
        r"days?|hours?|hrs?|minutes?|mins?|seconds?|secs?)"
    )
    if objTimePattern.search(strValue):
        return True

    # Nhận diện định dạng timedelta của pandas, ví dụ: "2 days 03:00:00"
    if re.search(r"\d+\s+days?\s+\d+:\d+", strValue):
        return True

    return False


def _normalize_time_to_hours(objValue):
    """Chuẩn hóa giá trị thời gian về số giờ (float)."""
    if pd.isna(objValue):
        return objValue

    # Trường hợp giá trị đã là Timedelta
    if isinstance(objValue, pd.Timedelta):
        dblTotalHours = objValue.total_seconds() / 3600.0
        return dblTotalHours

    strValue = str(objValue).strip().lower()
    if strValue == "":
        return objValue

    dblHours = 0.0
    bolMatched = False

    # Ngày (ngày/ngay/day/days)
    objDayMatch = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:ngày|ngay|days?)", strValue)
    if objDayMatch:
        dblHours += float(objDayMatch.group(1).replace(",", ".")) * 24
        bolMatched = True

    # Giờ (giờ/gio/hour/hours/hr/hrs)
    objHourMatch = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:giờ|gio|hours?|hrs?)", strValue)
    if objHourMatch:
        dblHours += float(objHourMatch.group(1).replace(",", "."))
        bolMatched = True

    # Phút (phút/phut/minute/minutes/min/mins)
    objMinuteMatch = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:phút|phut|minutes?|mins?)", strValue)
    if objMinuteMatch:
        dblHours += float(objMinuteMatch.group(1).replace(",", ".")) / 60.0
        bolMatched = True

    # Giây (giây/giay/second/seconds/sec/secs)
    objSecondMatch = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:giây|giay|seconds?|secs?)", strValue)
    if objSecondMatch:
        dblHours += float(objSecondMatch.group(1).replace(",", ".")) / 3600.0
        bolMatched = True

    if bolMatched:
        return dblHours

    # Thử parse định dạng timedelta chuẩn của pandas (vd: "2 days 03:00:00")
    try:
        tdValue = pd.to_timedelta(strValue, errors="coerce")
        if pd.notna(tdValue):
            return tdValue.total_seconds() / 3600.0
    except Exception:
        pass

    # Nếu chỉ là số thuần, giữ nguyên/convert sang float (coi như giờ)
    try:
        return float(strValue.replace(",", "."))
    except ValueError:
        return objValue


def seprate_composite(dfData: pd.DataFrame) -> pd.DataFrame:
    """
    Chuẩn hóa dữ liệu về dạng 1NF bằng cách tách các giá trị composite/multi-value
    trong một ô thành các dòng riêng biệt (mỗi ô chỉ còn giá trị atomic).

    Quy tắc:
    - Cột có giá trị dạng list/tuple/set: tách và explode thành từng dòng.
    - Cột object/string có chuỗi chứa delimiter đa giá trị (|, ;, xuống dòng, ',', '/'):
      tách thành các giá trị con rồi explode.
    - Chỉ tách khi cột có dấu hiệu multi-value rõ ràng để tránh tách nhầm văn bản/số/ngày.
    - Không sửa dfData gốc; trả về DataFrame mới.
    """
    if dfData is None or dfData.empty:
        return dfData

    dfResult = dfData.copy()
    arrColumns = list(dfResult.columns)

    for strCol in arrColumns:
        if strCol not in dfResult.columns:
            continue

        srCol = dfResult[strCol]

        # 1) Giá trị dạng list/tuple/set -> explode trực tiếp
        srNonNull = srCol.dropna()
        if not srNonNull.empty:
            bolIsListLike = srNonNull.apply(lambda objValue: isinstance(objValue, (list, tuple, set))).mean() > 0.5
            if bolIsListLike:
                dfResult[strCol] = srCol.apply(
                    lambda objValue: list(objValue) if isinstance(objValue, (list, tuple, set)) else objValue
                )
                dfResult = dfResult.explode(strCol, ignore_index=True)
                dfResult[strCol] = dfResult[strCol].apply(_normalize_atomic_value)
                continue

        # Chỉ xử lý cột object/string
        if not (pd.api.types.is_object_dtype(srCol) or pd.api.types.is_string_dtype(srCol)):
            continue

        srSample = srCol.dropna()
        if srSample.empty:
            continue

        srSampleStr = srSample.astype(str).str.strip()
        srSampleStr = srSampleStr[srSampleStr != ""]
        if srSampleStr.empty:
            continue

        strDelimiter = _detect_composite_delimiter(srSampleStr)
        if strDelimiter is None:
            continue

        def _split_value(objValue, strDelim=strDelimiter):
            if pd.isna(objValue):
                return objValue
            if isinstance(objValue, (list, tuple, set)):
                arrItems = list(objValue)
            else:
                strValue = str(objValue).strip()
                if strValue == "":
                    return objValue
                arrItems = strValue.split(strDelim)

            arrCleaned = []
            for objItem in arrItems:
                strItem = str(objItem).strip()
                if strItem != "":
                    arrCleaned.append(strItem)

            if len(arrCleaned) == 0:
                return objValue
            if len(arrCleaned) == 1:
                return arrCleaned[0]
            return arrCleaned

        srSplit = srCol.apply(_split_value)
        bolHasComposite = srSplit.apply(lambda objValue: isinstance(objValue, list) and len(objValue) > 1).any()
        if not bolHasComposite:
            continue

        dfResult[strCol] = srSplit
        dfResult = dfResult.explode(strCol, ignore_index=True)
        dfResult[strCol] = dfResult[strCol].apply(_normalize_atomic_value)

    return dfResult.reset_index(drop=True)


def _detect_composite_delimiter(srSampleStr: pd.Series):
    """Phát hiện delimiter của cột composite/multi-value. Trả về None nếu không phải."""
    arrDelimiters = ["|", ";", "\n", ",", "/"]
    if len(srSampleStr) == 0:
        return None

    for strDelimiter in arrDelimiters:
        srHasDelimiter = srSampleStr.str.contains(re.escape(strDelimiter), regex=True, na=False)
        dblDelimiterRatio = float(srHasDelimiter.mean())
        if dblDelimiterRatio < 0.2:
            continue

        srMatched = srSampleStr[srHasDelimiter]
        if srMatched.empty:
            continue

        intValidSplitCount = 0
        intMultiTokenCount = 0
        for strValue in srMatched.head(50):
            arrTokens = [strToken.strip() for strToken in strValue.split(strDelimiter) if strToken.strip() != ""]
            if len(arrTokens) >= 2:
                intValidSplitCount += 1
                intMultiTokenCount += 1

        intChecked = len(srMatched.head(50))
        if intChecked == 0:
            continue
        if (intValidSplitCount / float(intChecked)) < 0.8:
            continue

        if strDelimiter in [",", "/"]:
            if not _looks_like_delimited_list(srMatched, strDelimiter):
                continue

        if intMultiTokenCount > 0:
            return strDelimiter

    return None


def _looks_like_delimited_list(srValues: pd.Series, strDelimiter: str) -> bool:
    """Heuristic tránh tách nhầm văn bản/số/ngày cho delimiter ',' hoặc '/'."""
    intChecked = 0
    intListLike = 0

    for strValue in srValues.head(50):
        arrTokens = [strToken.strip() for strToken in str(strValue).split(strDelimiter) if strToken.strip() != ""]
        if len(arrTokens) < 2:
            continue

        intChecked += 1
        intShortTokens = sum(1 for strToken in arrTokens if len(strToken) <= 30)
        if (intShortTokens / float(len(arrTokens))) < 0.8:
            continue

        bolAllNumeric = all(re.fullmatch(r"\d+(?:[.,]\d+)?", strToken) is not None for strToken in arrTokens)
        if strDelimiter == "/" and bolAllNumeric:
            continue
        if strDelimiter == "," and bolAllNumeric:
            continue

        intListLike += 1

    if intChecked == 0:
        return False
    return (intListLike / float(intChecked)) >= 0.7


def _normalize_atomic_value(objValue):
    """Trim giá trị atomic sau khi tách."""
    if pd.isna(objValue):
        return objValue
    if isinstance(objValue, str):
        return objValue.strip()
    return objValue

def _split_composite_cell(objValue, strDelimiter):
    """Tách 1 ô composite thành list các giá trị atomic (list rỗng nếu ô trống/NaN)."""
    if isinstance(objValue, (list, tuple, set)):
        arrItems = list(objValue)
    elif pd.isna(objValue):
        return []
    elif strDelimiter is None:
        return [objValue]
    else:
        arrItems = str(objValue).split(strDelimiter)

    arrCleaned = []
    for objItem in arrItems:
        objItem = _normalize_atomic_value(objItem)
        if objItem is not None and not (isinstance(objItem, str) and objItem == "") and not pd.isna(objItem):
            arrCleaned.append(objItem)
    return arrCleaned


def seprate_composite_tables(dfData: pd.DataFrame, strKeyName: str = "row_id") -> list:
    if not isinstance(strKeyName, str) or not strKeyName.strip() or strKeyName == "row_id":
        raise ValueError("Phải chỉ định tên cột khóa hợp lệ và khác 'row_id'!")

    if strKeyName in dfData.columns:
        raise ValueError(f"Cột khóa '{strKeyName}' đã tồn tại trong dfData!")
    """
    Tách các cột composite/multi-value thành BẢNG RIÊNG thay vì explode vào cùng 1 bảng.

    Explode nhiều cột trong cùng 1 bảng làm số dòng nhân lên (tích Descartes):
    cột A có 3 giá trị, cột B có 4 giá trị -> 12 dòng cho 1 bản ghi gốc.
    Hàm này giữ bảng chính 1 dòng/bản ghi và mỗi cột composite thành 1 bảng con
    [strKeyName, <tên cột>] -> tổng số dòng chỉ là cộng (3 + 4), không phải nhân.

    Returns:
        list[pd.DataFrame]: [bảng chính, bảng con 1, bảng con 2, ...].
        Bảng con có attrs["column"] = tên cột gốc. Nối lại bằng merge trên strKeyName khi cần.
    """
    if dfData is None or dfData.empty:
        return [dfData]

    dfMain = dfData.copy().reset_index(drop=True)
    dfMain.insert(0, strKeyName, range(len(dfMain)))
    arrChildTables = []

    for strCol in list(dfData.columns):
        srCol = dfMain[strCol]
        srNonNull = srCol.dropna()
        if srNonNull.empty:
            continue

        strDelimiter = None
        bolIsListLike = srNonNull.apply(lambda objValue: isinstance(objValue, (list, tuple, set))).mean() > 0.5
        if not bolIsListLike:
            if not (pd.api.types.is_object_dtype(srCol) or pd.api.types.is_string_dtype(srCol)):
                continue
            srSampleStr = srNonNull.astype(str).str.strip()
            srSampleStr = srSampleStr[srSampleStr != ""]
            if srSampleStr.empty:
                continue
            strDelimiter = _detect_composite_delimiter(srSampleStr)
            if strDelimiter is None:
                continue

        srSplit = srCol.apply(lambda objValue: _split_composite_cell(objValue, strDelimiter))
        if not srSplit.apply(len).gt(1).any():
            continue

        #
        dfChild = (
            pd.DataFrame({strKeyName: dfMain[strKeyName], strCol: srSplit})
            .explode(strCol, ignore_index=True)
            .dropna(subset=[strCol])
            .reset_index(drop=True)
        )
        dfChild.attrs["column"] = strCol
        arrChildTables.append(dfChild)
        dfMain = dfMain.drop(columns=[strCol])

    return [dfMain] + arrChildTables
