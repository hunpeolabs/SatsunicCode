"""splitting-a-string-into-descending-consecutive-values dsa-245-v1; algorithmic Python json-solve-v1."""
from functools import lru_cache

def solve_splitting_a_string_into_descending_consecutive_values(data):
    digits = data['digits']

    @lru_cache(None)
    def following(start, previous):
        if start == len(digits):
            return True
        if previous == 0:
            return False
        expected, value = (previous - 1, 0)
        for end in range(start, len(digits)):
            value = value * 10 + int(digits[end])
            if value > expected:
                break
            if value == expected and following(end + 1, value):
                return True
        return False
    return any((following(cut, int(digits[:cut])) for cut in range(1, len(digits))))

def solve(data):
    return solve_splitting_a_string_into_descending_consecutive_values(data)
