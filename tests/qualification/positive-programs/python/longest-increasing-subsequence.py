"""longest-increasing-subsequence dsa-310-v1; algorithmic Python json-solve-v1."""
from bisect import bisect_left, bisect_right

def subsequence_lengths(values, nondecreasing=False):
    tails, lengths = ([], [])
    for value in values:
        i = bisect_right(tails, value) if nondecreasing else bisect_left(tails, value)
        if i == len(tails):
            tails.append(value)
        else:
            tails[i] = value
        lengths.append(i + 1)
    return (len(tails), lengths)

def solve_longest_increasing_subsequence(data):
    return subsequence_lengths(data['values'])[0]

def solve(data):
    return solve_longest_increasing_subsequence(data)
