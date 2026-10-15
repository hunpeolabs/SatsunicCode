"""roman-to-integer dsa-403-v1; algorithmic Python json-solve-v1."""
def solve_roman_to_integer(data):
    symbols, roman, total = ({'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000}, data['roman'], 0)
    for i, char in enumerate(roman):
        value = symbols[char]
        total += -value if i + 1 < len(roman) and value < symbols[roman[i + 1]] else value
    return total

def solve(data):
    return solve_roman_to_integer(data)
