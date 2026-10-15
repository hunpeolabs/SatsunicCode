"""find-first-and-last-position-of-element-in-sorted-array dsa-131-v1; algorithmic Python json-solve-v1."""
from bisect import bisect_left, bisect_right

def solve_find_first_and_last_position_of_element_in_sorted_array(data):
    a, target = (data['values'], data['target'])
    i = bisect_left(a, target)
    return [-1, -1] if i == len(a) or a[i] != target else [i, bisect_right(a, target) - 1]

def solve(data):
    return solve_find_first_and_last_position_of_element_in_sorted_array(data)
