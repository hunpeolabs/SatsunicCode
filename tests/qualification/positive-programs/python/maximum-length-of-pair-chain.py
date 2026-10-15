"""maximum-length-of-pair-chain dsa-378-v1; algorithmic Python json-solve-v1."""
def solve_maximum_length_of_pair_chain(data):
    end, count = (float('-inf'), 0)
    for start, finish in sorted(data['pairs'], key=lambda p: (p[1], p[0])):
        if start > end:
            count += 1
            end = finish
    return count

def solve(data):
    return solve_maximum_length_of_pair_chain(data)
