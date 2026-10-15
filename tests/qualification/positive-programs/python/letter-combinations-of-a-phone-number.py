"""letter-combinations-of-a-phone-number dsa-243-v1; algorithmic Python json-solve-v1."""
def solve_letter_combinations_of_a_phone_number(data):
    digits = data['digits']
    if not digits:
        return []
    letters = {'2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl', '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz'}
    result = ['']
    for digit in digits:
        result = [prefix + char for prefix in result for char in letters[digit]]
    return result

def solve(data):
    return solve_letter_combinations_of_a_phone_number(data)
