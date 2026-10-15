"""Actual weighted-graph algorithms with exact rational arithmetic."""
from collections import deque, defaultdict, Counter
from functools import lru_cache
from math import gcd
import heapq


class Sets:
    def __init__(self, n):
        self.parent, self.size = list(range(n)), [1] * n
    def find(self, a):
        while self.parent[a] != a:
            self.parent[a] = self.parent[self.parent[a]]
            a = self.parent[a]
        return a
    def union(self, a, b):
        x, y = self.find(a), self.find(b)
        if x == y:
            return False
        if self.size[x] < self.size[y]:
            x, y = y, x
        self.parent[y] = x
        self.size[x] += self.size[y]
        return True


def adjacency(n, edges, directed=False):
    graph = [[] for _ in range(n)]
    for edge in edges:
        a, b = edge[:2]
        graph[a].append(b)
        if not directed:
            graph[b].append(a)
    return graph


def reachable(graph, start):
    seen, queue = {start}, [start]
    for at in queue:
        for child in graph[at]:
            if child not in seen:
                seen.add(child)
                queue.append(child)
    return seen


def grid_neighbors(grid, r, c):
    return [(r + dr, c + dc) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= r + dr < len(grid) and 0 <= c + dc < len(grid[0])]


def solve_find_closest_node_to_given_two_nodes(data):
    edges = data['edges']
    def distances(start):
        result, step = [-1] * len(edges), 0
        while start != -1 and result[start] == -1:
            result[start] = step
            step += 1
            start = edges[start]
        return result
    a, b = distances(data['node1']), distances(data['node2'])
    candidates = [(max(a[i], b[i]), i) for i in range(len(edges)) if a[i] >= 0 and b[i] >= 0]
    return min(candidates)[1] if candidates else -1


def solve_as_far_from_land_as_possible(data):
    grid = data['grid']
    distance = [[-1] * len(grid[0]) for _ in grid]
    queue = [(r, c) for r, row in enumerate(grid) for c, value in enumerate(row) if value]
    if not queue or len(queue) == len(grid) * len(grid[0]):
        return -1
    for r, c in queue:
        distance[r][c] = 0
    best = 0
    for r, c in queue:
        for nr, nc in grid_neighbors(grid, r, c):
            if distance[nr][nc] == -1:
                distance[nr][nc] = distance[r][c] + 1
                best = max(best, distance[nr][nc])
                queue.append((nr, nc))
    return best


def solve_shortest_path_with_alternating_colors(data):
    graph = [adjacency(data['n'], data['redEdges'], True), adjacency(data['n'], data['blueEdges'], True)]
    distance, queue = [[-1, -1] for _ in range(data['n'])], [(0, 0), (0, 1)]
    distance[0] = [0, 0]
    for at, last in queue:
        color = 1 - last
        for child in graph[color][at]:
            if distance[child][color] == -1:
                distance[child][color] = distance[at][last] + 1
                queue.append((child, color))
    return [min((v for v in row if v >= 0), default=-1) for row in distance]


def solve_minimum_fuel_cost_to_report_to_the_capital(data):
    graph = adjacency(data['n'], data['roads'])
    parent, order, size = [-1] * data['n'], [0], [1] * data['n']
    parent[0] = 0
    for at in order:
        for child in graph[at]:
            if parent[child] == -1:
                parent[child] = at
                order.append(child)
    total = 0
    for at in reversed(order[1:]):
        total += (size[at] + data['seats'] - 1) // data['seats']
        size[parent[at]] += size[at]
    return total


def solve_minimum_score_of_a_path_between_two_cities(data):
    graph = adjacency(data['n'], [(a - 1, b - 1) for a, b, _ in data['roads']])
    seen = reachable(graph, 0)
    return min(w for a, b, w in data['roads'] if a - 1 in seen)


def interior_groups(grid, land):
    seen, groups = set(), []
    for r, row in enumerate(grid):
        for c, value in enumerate(row):
            if value != land or (r, c) in seen:
                continue
            queue, boundary = [(r, c)], False
            seen.add((r, c))
            for nr, nc in queue:
                boundary |= nr in (0, len(grid) - 1) or nc in (0, len(row) - 1)
                for child in grid_neighbors(grid, nr, nc):
                    x, y = child
                    if grid[x][y] == land and child not in seen:
                        seen.add(child)
                        queue.append(child)
            if not boundary:
                groups.append(queue)
    return groups


def solve_number_of_closed_islands(data):
    return len(interior_groups(data['grid'], 0))


def solve_number_of_enclaves(data):
    return sum(len(group) for group in interior_groups(data['grid'], 1))


def solve_minimum_number_of_vertices_to_reach_all_nodes(data):
    incoming = {b for a, b in data['edges']}
    return [i for i in range(data['n']) if i not in incoming]


def solve_is_graph_bipartite(data):
    graph, colors = adjacency(data['n'], data['edges']), [-1] * data['n']
    for start in range(data['n']):
        if colors[start] != -1:
            continue
        colors[start], queue = 0, [start]
        for at in queue:
            for child in graph[at]:
                if colors[child] == colors[at]:
                    return False
                if colors[child] == -1:
                    colors[child] = 1 - colors[at]
                    queue.append(child)
    return True


def rational(n, d=1):
    divisor = gcd(n, d)
    return n // divisor, d // divisor


def multiply(a, b):
    return rational(a[0] * b[0], a[1] * b[1])


def rational_json(value):
    return {'numerator': str(value[0]), 'denominator': str(value[1])}


def solve_evaluate_division(data):
    graph, result = defaultdict(list), []
    for equation in data['equations']:
        a, b, ratio = equation['a'], equation['b'], equation['ratio']
        value = rational(ratio['numerator'], ratio['denominator'])
        graph[a].append((b, value))
        graph[b].append((a, (value[1], value[0])))
    for start, end in data['queries']:
        answer = None
        if start in graph and end in graph:
            seen, queue = {start}, [(start, (1, 1))]
            for at, value in queue:
                if at == end:
                    answer = rational_json(value)
                    break
                for child, weight in graph[at]:
                    if child not in seen:
                        seen.add(child)
                        queue.append((child, multiply(value, weight)))
        result.append(answer)
    return result


def solve_detonate_the_maximum_bombs(data):
    bombs = data['bombs']
    graph = [[i for i, (a, b, _) in enumerate(bombs) if (x - a) ** 2 + (y - b) ** 2 <= radius ** 2] for x, y, radius in bombs]
    return max((len(reachable(graph, i)) for i in range(len(bombs))), default=0)


def solve_largest_color_value_in_a_directed_graph(data):
    colors, edges = data['colors'], data['edges']
    graph, degree, dp = adjacency(len(colors), edges, True), [0] * len(colors), [[0] * 26 for _ in colors]
    for a, b in edges:
        degree[b] += 1
    queue, best = [i for i, d in enumerate(degree) if not d], 0
    for at in queue:
        dp[at][ord(colors[at]) - 97] += 1
        best = max(best, max(dp[at]))
        for child in graph[at]:
            dp[child] = [max(x, y) for x, y in zip(dp[child], dp[at])]
            degree[child] -= 1
            if degree[child] == 0:
                queue.append(child)
    return best if len(queue) == len(colors) else -1


def solve_minimum_number_of_days_to_eat_n_oranges(data):
    @lru_cache(None)
    def days(n):
        if n <= 1:
            return n
        return 1 + min(n % 2 + days(n // 2), n % 3 + days(n // 3))
    return days(data['n'])


def solve_word_ladder(data):
    if data['begin'] == data['end']:
        return 1
    remaining = set(data['words'])
    if data['end'] not in remaining:
        return 0
    remaining.discard(data['begin'])
    queue = [(data['begin'], 1)]
    for word, length in queue:
        for position in range(len(word)):
            for char in 'abcdefghijklmnopqrstuvwxyz':
                child = word[:position] + char + word[position + 1:]
                if child in remaining:
                    if child == data['end']:
                        return length + 1
                    remaining.remove(child)
                    queue.append((child, length + 1))
    return 0


def minimax_grid(grid, rising):
    rows, columns = len(grid), len(grid[0])
    distance = [[float('inf')] * columns for _ in grid]
    distance[0][0] = grid[0][0] if rising else 0
    heap = [(distance[0][0], 0, 0)]
    while heap:
        cost, r, c = heapq.heappop(heap)
        if cost != distance[r][c]:
            continue
        if r == rows - 1 and c == columns - 1:
            return cost
        for nr, nc in grid_neighbors(grid, r, c):
            value = max(cost, grid[nr][nc] if rising else abs(grid[r][c] - grid[nr][nc]))
            if value < distance[nr][nc]:
                distance[nr][nc] = value
                heapq.heappush(heap, (value, nr, nc))
    raise ValueError('unreachable grid')


def solve_path_with_minimum_effort(data):
    return minimax_grid(data['heights'], False)


def solve_reconstruct_itinerary(data):
    graph = defaultdict(list)
    for a, b in data['tickets']:
        graph[a].append(b)
    for row in graph.values():
        row.sort(reverse=True)
    stack, result = ['JFK'], []
    while stack:
        if graph[stack[-1]]:
            stack.append(graph[stack[-1]].pop())
        else:
            result.append(stack.pop())
    return result[::-1]


def solve_min_cost_to_connect_all_points(data):
    points = data['points']
    if not points:
        return 0
    used, distance, total = set(), [float('inf')] * len(points), 0
    distance[0] = 0
    for _ in points:
        at = min((i for i in range(len(points)) if i not in used), key=lambda i: distance[i])
        used.add(at)
        total += distance[at]
        for i in range(len(points)):
            if i not in used:
                distance[i] = min(distance[i], abs(points[at][0] - points[i][0]) + abs(points[at][1] - points[i][1]))
    return total


def solve_network_delay_time(data):
    graph, distance = [[] for _ in range(data['n'])], [float('inf')] * data['n']
    for a, b, w in data['times']:
        graph[a - 1].append((b - 1, w))
    distance[data['start'] - 1] = 0
    heap = [(0, data['start'] - 1)]
    while heap:
        cost, at = heapq.heappop(heap)
        if cost != distance[at]:
            continue
        for child, weight in graph[at]:
            if cost + weight < distance[child]:
                distance[child] = cost + weight
                heapq.heappush(heap, (cost + weight, child))
    return -1 if max(distance) == float('inf') else max(distance)


def solve_path_with_maximum_probability(data):
    graph, best, used = [[] for _ in range(data['n'])], [(0, 1)] * data['n'], set()
    for a, b, n, d in data['edges']:
        weight = rational(n, d)
        graph[a].append((b, weight))
        graph[b].append((a, weight))
    best[data['start']] = (1, 1)
    for _ in range(data['n']):
        at = None
        for i in range(data['n']):
            if i not in used and (at is None or best[i][0] * best[at][1] > best[at][0] * best[i][1]):
                at = i
        used.add(at)
        for child, weight in graph[at]:
            if child in used:
                continue
            candidate = multiply(best[at], weight)
            if candidate[0] * best[child][1] > best[child][0] * candidate[1]:
                best[child] = candidate
    return rational_json(best[data['end']])


def solve_swim_in_rising_water(data):
    return minimax_grid(data['grid'], True)


def solve_alien_dictionary(data):
    words = data['words']
    graph = {c: set() for word in words for c in word}
    for i in range(1, len(words)):
        a, b = words[i - 1], words[i]
        j = 0
        while j < min(len(a), len(b)) and a[j] == b[j]:
            j += 1
        if j == len(b) and len(a) > len(b):
            return ''
        if j < min(len(a), len(b)):
            graph[a[j]].add(b[j])
    degree = {c: 0 for c in graph}
    for row in graph.values():
        for c in row:
            degree[c] += 1
    heap = [c for c in graph if degree[c] == 0]
    heapq.heapify(heap)
    result = []
    while heap:
        c = heapq.heappop(heap)
        result.append(c)
        for child in graph[c]:
            degree[child] -= 1
            if degree[child] == 0:
                heapq.heappush(heap, child)
    return ''.join(result) if len(result) == len(graph) else ''


def solve_cheapest_flights_within_k_stops(data):
    distance = [float('inf')] * data['n']
    distance[data['src']] = 0
    for _ in range(data['k'] + 1):
        following = distance[:]
        for a, b, w in data['flights']:
            following[b] = min(following[b], distance[a] + w)
        distance = following
    return -1 if distance[data['dst']] == float('inf') else distance[data['dst']]


def solve_number_of_good_paths(data):
    values, graph = data['values'], adjacency(len(data['values']), data['edges'])
    sets, groups, count = Sets(len(values)), defaultdict(list), len(values)
    for i, value in enumerate(values):
        groups[value].append(i)
    for value in sorted(groups):
        for i in groups[value]:
            for child in graph[i]:
                if values[child] <= value:
                    sets.union(i, child)
        counts = Counter(sets.find(i) for i in groups[value])
        count += sum(c * (c - 1) // 2 for c in counts.values())
    return count


def solve_remove_max_number_of_edges_to_keep_graph_fully_traversable(data):
    alice, bob, used = Sets(data['n']), Sets(data['n']), 0
    for kind, a, b in sorted(data['edges'], reverse=True):
        if kind == 3:
            x, y = alice.union(a - 1, b - 1), bob.union(a - 1, b - 1)
            used += x or y
        elif kind == 1:
            used += alice.union(a - 1, b - 1)
        else:
            used += bob.union(a - 1, b - 1)
    if any(alice.find(i) != alice.find(0) or bob.find(i) != bob.find(0) for i in range(data['n'])):
        return -1
    return len(data['edges']) - used


def solve_find_critical_and_pseudo_critical_edges_in_minimum_spanning_tree(data):
    edges, n = data['edges'], data['n']
    ordered = sorted(range(len(edges)), key=lambda i: (edges[i][2], i))
    def cost(skip=-1, force=-1):
        sets, total, count = Sets(n), 0, 0
        if force != -1:
            a, b, w = edges[force]
            sets.union(a, b)
            total, count = w, 1
        for i in ordered:
            if i in (skip, force):
                continue
            a, b, w = edges[i]
            if sets.union(a, b):
                total += w
                count += 1
        return total if count == n - 1 else float('inf')
    baseline, critical, pseudo = cost(), [], []
    for i in range(len(edges)):
        if cost(skip=i) > baseline:
            critical.append(i)
        elif cost(force=i) == baseline:
            pseudo.append(i)
    return {'critical': critical, 'pseudoCritical': pseudo}
