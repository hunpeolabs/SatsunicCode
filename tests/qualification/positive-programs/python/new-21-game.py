"""new-21-game dsa-327-v1; algorithmic Python json-solve-v1."""
from math import gcd

def solve_new_21_game(data):
    n, k, max_points = (data['n'], data['k'], data['maxPts'])
    if not k or n >= k + max_points - 1:
        return {'numerator': '1', 'denominator': '1'}
    if n < k:
        return {'numerator': '0', 'denominator': '1'}
    denominator = max_points ** k
    mass, window, answer = ([0] * (k + max_points), denominator, 0)
    mass[0] = denominator
    for score in range(1, len(mass)):
        mass[score] = window // max_points
        if score < k:
            window += mass[score]
        elif score <= n:
            answer += mass[score]
        expired = score - max_points
        if 0 <= expired < k:
            window -= mass[expired]
    divisor = gcd(answer, denominator)
    return {'numerator': str(answer // divisor), 'denominator': str(denominator // divisor)}

def solve(data):
    return solve_new_21_game(data)
