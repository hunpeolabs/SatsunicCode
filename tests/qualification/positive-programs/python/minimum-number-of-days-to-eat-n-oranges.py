"""minimum-number-of-days-to-eat-n-oranges dsa-287-v1; algorithmic Python json-solve-v1."""
from functools import lru_cache

def solve_minimum_number_of_days_to_eat_n_oranges(data):

    @lru_cache(None)
    def days(n):
        if n <= 1:
            return n
        return 1 + min(n % 2 + days(n // 2), n % 3 + days(n // 3))
    return days(data['n'])

def solve(data):
    return solve_minimum_number_of_days_to_eat_n_oranges(data)
