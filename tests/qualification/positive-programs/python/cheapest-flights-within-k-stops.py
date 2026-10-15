"""cheapest-flights-within-k-stops dsa-296-v1; algorithmic Python json-solve-v1."""
def solve_cheapest_flights_within_k_stops(data):
    distance = [float('inf')] * data['n']
    distance[data['src']] = 0
    for _ in range(data['k'] + 1):
        following = distance[:]
        for a, b, w in data['flights']:
            following[b] = min(following[b], distance[a] + w)
        distance = following
    return -1 if distance[data['dst']] == float('inf') else distance[data['dst']]

def solve(data):
    return solve_cheapest_flights_within_k_stops(data)
