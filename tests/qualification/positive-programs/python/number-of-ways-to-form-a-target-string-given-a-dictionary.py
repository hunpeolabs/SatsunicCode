"""number-of-ways-to-form-a-target-string-given-a-dictionary dsa-359-v1; algorithmic Python json-solve-v1."""
from collections import Counter
MOD = 1000000007

def solve_number_of_ways_to_form_a_target_string_given_a_dictionary(data):
    words, target = (data['words'], data['target'])
    width = len(words[0]) if words else 0
    dp = [1] + [0] * len(target)
    for column in range(width):
        counts = Counter((word[column] for word in words))
        for j in range(len(target), 0, -1):
            dp[j] = (dp[j] + dp[j - 1] * counts[target[j - 1]]) % MOD
    return dp[-1]

def solve(data):
    return solve_number_of_ways_to_form_a_target_string_given_a_dictionary(data)
