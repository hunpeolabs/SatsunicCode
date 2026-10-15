"""find-median-from-data-stream dsa-230-v1; algorithmic Python json-solve-v1."""
import heapq

def solve_find_median_from_data_stream(data):
    lower, upper, result = ([], [], [])
    for op in data['operations']:
        if op['op'] == 'add':
            value = op['value']
            if not lower or value <= -lower[0]:
                heapq.heappush(lower, -value)
            else:
                heapq.heappush(upper, value)
            if len(lower) > len(upper) + 1:
                heapq.heappush(upper, -heapq.heappop(lower))
            if len(upper) > len(lower):
                heapq.heappush(lower, -heapq.heappop(upper))
            result.append(None)
        elif not lower:
            result.append(None)
        elif len(lower) > len(upper):
            result.append({'numerator': -lower[0], 'denominator': 1})
        else:
            total = -lower[0] + upper[0]
            result.append({'numerator': total if total % 2 else total // 2, 'denominator': 2 if total % 2 else 1})
    return result

def solve(data):
    return solve_find_median_from_data_stream(data)
