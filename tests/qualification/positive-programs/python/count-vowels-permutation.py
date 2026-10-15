"""count-vowels-permutation dsa-351-v1; algorithmic Python json-solve-v1."""
MOD = 1000000007

def solve_count_vowels_permutation(data):
    if data['length'] == 0:
        return 1
    a = e = i = o = u = 1
    for _ in range(1, data['length']):
        a, e, i, o, u = ((e + i + u) % MOD, (a + i) % MOD, (e + o) % MOD, i, (i + o) % MOD)
    return (a + e + i + o + u) % MOD

def solve(data):
    return solve_count_vowels_permutation(data)
