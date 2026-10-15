"""sliding-window-maximum dsa-093-v1; algorithmic Python json-solve-v1."""
from collections import deque

def solve_sliding_window_maximum(data):
    a, k, queue, result = (data['values'], data['k'], deque(), [])
    for i, value in enumerate(a):
        while queue and queue[0] <= i - k:
            queue.popleft()
        while queue and a[queue[-1]] <= value:
            queue.pop()
        queue.append(i)
        if i >= k - 1:
            result.append(a[queue[0]])
    return result

def solve(data):
    return solve_sliding_window_maximum(data)
