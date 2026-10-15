"""excel-sheet-column-title dsa-389-v1; algorithmic Python json-solve-v1."""
def solve_excel_sheet_column_title(data):
    value, result = (data['number'], '')
    while value:
        value -= 1
        result = chr(65 + value % 26) + result
        value //= 26
    return result

def solve(data):
    return solve_excel_sheet_column_title(data)
