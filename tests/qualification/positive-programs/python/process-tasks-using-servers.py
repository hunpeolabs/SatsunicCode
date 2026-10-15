"""process-tasks-using-servers dsa-225-v1; algorithmic Python json-solve-v1."""
import heapq

def solve_process_tasks_using_servers(data):
    idle = [(weight, i) for i, weight in enumerate(data['weights'])]
    heapq.heapify(idle)
    busy, result, time = ([], [], 0)
    for i, duration in enumerate(data['tasks']):
        time = max(time, i)
        while busy and busy[0][0] <= time:
            _, weight, server = heapq.heappop(busy)
            heapq.heappush(idle, (weight, server))
        if not idle:
            time = busy[0][0]
            while busy and busy[0][0] <= time:
                _, weight, server = heapq.heappop(busy)
                heapq.heappush(idle, (weight, server))
        weight, server = heapq.heappop(idle)
        result.append(server)
        heapq.heappush(busy, (time + duration, weight, server))
    return result

def solve(data):
    return solve_process_tasks_using_servers(data)
