"""zigzag-conversion dsa-409-v1; algorithmic Python json-solve-v1."""
def solve_zigzag_conversion(data):
    text, rows = (data['text'], data['rows'])
    if rows == 1 or rows >= len(text):
        return text
    buckets, row, direction = ([''] * rows, 0, 1)
    for char in text:
        buckets[row] += char
        if row == 0:
            direction = 1
        elif row == rows - 1:
            direction = -1
        row += direction
    return ''.join(buckets)

def solve(data):
    return solve_zigzag_conversion(data)
