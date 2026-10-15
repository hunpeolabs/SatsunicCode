"""powx-n dsa-405-v1; algorithmic Python json-solve-v1."""
from math import gcd

def solve_powx_n(data):
    n, d, exponent = (data['numerator'], data['denominator'], data['exponent'])
    divisor = gcd(n, d)
    n, d = (n // divisor, d // divisor)

    def power(base, count):
        result = 1
        while count:
            if count & 1:
                result *= base
            base *= base
            count >>= 1
        return result
    n, d = (power(n, abs(exponent)), power(d, abs(exponent)))
    if exponent < 0:
        n, d = (d, n)
    if d < 0:
        n, d = (-n, -d)
    divisor = gcd(n, d)
    return {'numerator': str(n // divisor), 'denominator': str(d // divisor)}

def solve(data):
    return solve_powx_n(data)
