"""kth-largest-element-in-an-array dsa-218-v1; algorithmic Python json-solve-v1."""
import heapq

def solve_kth_largest_element_in_an_array(data):
    return heapq.nlargest(data['k'], data['values'])[-1]

def solve(data):
    return solve_kth_largest_element_in_an_array(data)
