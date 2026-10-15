"""Actual integer, matrix and geometry algorithms."""
from collections import Counter
from math import gcd


def solve_excel_sheet_column_title(data):
    value, result = data['number'], ''
    while value:
        value -= 1
        result = chr(65 + value % 26) + result
        value //= 26
    return result


def solve_greatest_common_divisor_of_strings(data):
    a, b = data['a'], data['b']
    return a[:gcd(len(a), len(b))] if a + b == b + a else ''


def solve_count_odd_numbers_in_an_interval_range(data):
    return (data['high'] + 1) // 2 - data['low'] // 2


def solve_matrix_diagonal_sum(data):
    matrix, total = data['matrix'], 0
    for r in range(len(matrix)):
        total += matrix[r][r]
        if r != len(matrix) - r - 1:
            total += matrix[r][len(matrix) - r - 1]
    return total


def solve_max_points_on_a_line(data):
    points, best = data['points'], 0
    for i, (x, y) in enumerate(points):
        slopes, same = Counter(), 1
        for j, (a, b) in enumerate(points):
            if i == j:
                continue
            dx, dy = a - x, b - y
            if dx == dy == 0:
                same += 1
                continue
            divisor = gcd(dx, dy)
            dx, dy = dx // divisor, dy // divisor
            if dx < 0 or dx == 0 and dy < 0:
                dx, dy = -dx, -dy
            slopes[dx, dy] += 1
        best = max(best, same + max(slopes.values(), default=0))
    return best


def solve_rotate_image(data):
    matrix = data['matrix']
    return [[matrix[len(matrix) - 1 - c][r] for c in range(len(matrix))] for r in range(len(matrix))]


def spiral_positions(rows, columns):
    result = []
    top, bottom, left, right = 0, rows - 1, 0, columns - 1
    while top <= bottom and left <= right:
        result.extend((top, c) for c in range(left, right + 1))
        top += 1
        result.extend((r, right) for r in range(top, bottom + 1))
        right -= 1
        if top <= bottom:
            result.extend((bottom, c) for c in range(right, left - 1, -1))
            bottom -= 1
        if left <= right:
            result.extend((r, left) for r in range(bottom, top - 1, -1))
            left += 1
    return result


def solve_spiral_matrix(data):
    matrix = data['matrix']
    return [matrix[r][c] for r, c in spiral_positions(len(matrix), len(matrix[0]) if matrix else 0)]


def solve_spiral_matrix_ii(data):
    n = data['size']
    result = [[0] * n for _ in range(n)]
    for value, (r, c) in enumerate(spiral_positions(n, n), 1):
        result[r][c] = value
    return result


def solve_set_matrix_zeroes(data):
    matrix = data['matrix']
    rows, columns = set(), set()
    for r, row in enumerate(matrix):
        for c, value in enumerate(row):
            if value == 0:
                rows.add(r)
                columns.add(c)
    return [[0 if r in rows or c in columns else v for c, v in enumerate(row)] for r, row in enumerate(matrix)]


def solve_happy_number(data):
    seen, value = set(), data['number']
    while value != 1 and value not in seen:
        seen.add(value)
        total = 0
        while value:
            total += (value % 10) ** 2
            value //= 10
        value = total
    return value == 1


def solve_plus_one(data):
    digits, carry = data['digits'][:], 1
    for i in range(len(digits) - 1, -1, -1):
        value = digits[i] + carry
        digits[i], carry = value % 10, value // 10
    return [1] + digits if carry else digits


def solve_palindrome_number(data):
    value = data['number']
    if value < 0 or value != 0 and value % 10 == 0:
        return False
    reversed_half = 0
    while value > reversed_half:
        reversed_half = reversed_half * 10 + value % 10
        value //= 10
    return value == reversed_half or value == reversed_half // 10


def solve_ugly_number(data):
    value = data['number']
    if value <= 0:
        return False
    for divisor in (2, 3, 5):
        while value % divisor == 0:
            value //= divisor
    return value == 1


def solve_shift_2d_grid(data):
    grid = data['grid']
    rows, columns = len(grid), len(grid[0]) if grid else 0
    if not rows or not columns:
        return [row[:] for row in grid]
    result = [[0] * columns for _ in grid]
    for r, row in enumerate(grid):
        for c, value in enumerate(row):
            destination = (r * columns + c + data['shift']) % (rows * columns)
            result[destination // columns][destination % columns] = value
    return result


def solve_roman_to_integer(data):
    symbols, roman, total = {'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000}, data['roman'], 0
    for i, char in enumerate(roman):
        value = symbols[char]
        total += -value if i + 1 < len(roman) and value < symbols[roman[i + 1]] else value
    return total


def solve_integer_to_roman(data):
    pairs = [(1000, 'M'), (900, 'CM'), (500, 'D'), (400, 'CD'), (100, 'C'), (90, 'XC'), (50, 'L'), (40, 'XL'), (10, 'X'), (9, 'IX'), (5, 'V'), (4, 'IV'), (1, 'I')]
    value, result = data['number'], ''
    for amount, symbol in pairs:
        count, value = divmod(value, amount)
        result += symbol * count
    return result


def solve_powx_n(data):
    n, d, exponent = data['numerator'], data['denominator'], data['exponent']
    divisor = gcd(n, d)
    n, d = n // divisor, d // divisor
    def power(base, count):
        result = 1
        while count:
            if count & 1:
                result *= base
            base *= base
            count >>= 1
        return result
    n, d = power(n, abs(exponent)), power(d, abs(exponent))
    if exponent < 0:
        n, d = d, n
    if d < 0:
        n, d = -n, -d
    divisor = gcd(n, d)
    return {'numerator': str(n // divisor), 'denominator': str(d // divisor)}


def solve_multiply_strings(data):
    a, b = data['a'], data['b']
    digits = [0] * (len(a) + len(b))
    for i, x in enumerate(a):
        for j, y in enumerate(b):
            digits[i + j + 1] += int(x) * int(y)
    for i in range(len(digits) - 1, 0, -1):
        digits[i - 1] += digits[i] // 10
        digits[i] %= 10
    return ''.join(map(str, digits)).lstrip('0') or '0'


def solve_detect_squares(data):
    counts, result = Counter(), []
    for op in data['operations']:
        x, y = op['point']
        if op['op'] == 'add':
            counts[x, y] += 1
            result.append(None)
        else:
            total = 0
            for (px, py), count in counts.items():
                if px != x and abs(px - x) == abs(py - y):
                    total += count * counts[x, py] * counts[px, y]
            result.append(total)
    return result


def solve_robot_bounded_in_circle(data):
    directions = ((0, 1), (1, 0), (0, -1), (-1, 0))
    x = y = direction = 0
    for instruction in data['instructions']:
        if instruction == 'L':
            direction = (direction - 1) % 4
        elif instruction == 'R':
            direction = (direction + 1) % 4
        else:
            dx, dy = directions[direction]
            x, y = x + dx, y + dy
    return (x == 0 and y == 0) or direction != 0


def solve_zigzag_conversion(data):
    text, rows = data['text'], data['rows']
    if rows == 1 or rows >= len(text):
        return text
    buckets, row, direction = [''] * rows, 0, 1
    for char in text:
        buckets[row] += char
        if row == 0:
            direction = 1
        elif row == rows - 1:
            direction = -1
        row += direction
    return ''.join(buckets)


def solve_find_missing_observations(data):
    missing = data['missing']
    if missing == 0:
        return []
    total = data['mean'] * (len(data['rolls']) + missing) - sum(data['rolls'])
    if not missing <= total <= 6 * missing:
        return []
    base, extra = divmod(total, missing)
    return [base + (i < extra) for i in range(missing)]
