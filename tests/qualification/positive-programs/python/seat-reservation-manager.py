"""seat-reservation-manager dsa-224-v1; algorithmic Python json-solve-v1."""
import heapq

def solve_seat_reservation_manager(data):
    returned, next_seat, result = ([], 1, [])
    for op in data['operations']:
        if op['op'] == 'unreserve':
            heapq.heappush(returned, op['seat'])
            result.append(None)
        elif returned:
            result.append(heapq.heappop(returned))
        else:
            result.append(next_seat)
            next_seat += 1
    return result

def solve(data):
    return solve_seat_reservation_manager(data)
