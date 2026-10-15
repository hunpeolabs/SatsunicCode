"""single-threaded-cpu dsa-223-v1; algorithmic Python json-solve-v1."""
import heapq

def solve_single_threaded_cpu(data):
    arrivals = sorted(((task['enqueue'], task['duration'], i) for i, task in enumerate(data['tasks'])))
    ready, result, index, time = ([], [], 0, 0)
    while index < len(arrivals) or ready:
        if not ready:
            time = max(time, arrivals[index][0])
        while index < len(arrivals) and arrivals[index][0] <= time:
            _, duration, i = arrivals[index]
            heapq.heappush(ready, (duration, i))
            index += 1
        duration, i = heapq.heappop(ready)
        result.append(i)
        time += duration
    return result

def solve(data):
    return solve_single_threaded_cpu(data)
