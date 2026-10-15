"""integer-to-roman dsa-404-v1; algorithmic Python json-solve-v1."""
def solve_integer_to_roman(data):
    pairs = [(1000, 'M'), (900, 'CM'), (500, 'D'), (400, 'CD'), (100, 'C'), (90, 'XC'), (50, 'L'), (40, 'XL'), (10, 'X'), (9, 'IX'), (5, 'V'), (4, 'IV'), (1, 'I')]
    value, result = (data['number'], '')
    for amount, symbol in pairs:
        count, value = divmod(value, amount)
        result += symbol * count
    return result

def solve(data):
    return solve_integer_to_roman(data)
