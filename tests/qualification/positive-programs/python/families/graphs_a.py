"""Actual graph, flood-fill, shortest-path and disjoint-set algorithms."""
from collections import deque, defaultdict


DIRECTIONS = ((1, 0), (-1, 0), (0, 1), (0, -1))
EIGHT = DIRECTIONS + ((1, 1), (1, -1), (-1, 1), (-1, -1))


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


def neighbors(r, c, rows, columns, diagonal=False):
    return [(r + dr, c + dc) for dr, dc in (EIGHT if diagonal else DIRECTIONS) if 0 <= r + dr < rows and 0 <= c + dc < columns]


def land_groups(grid):
    rows, columns = len(grid), len(grid[0]) if grid else 0
    seen, groups = set(), []
    for r in range(rows):
        for c in range(columns):
            if grid[r][c] != 1 or (r, c) in seen:
                continue
            group = [(r, c)]
            seen.add((r, c))
            for nr, nc in group:
                for child in neighbors(nr, nc, rows, columns):
                    x, y = child
                    if grid[x][y] == 1 and child not in seen:
                        seen.add(child)
                        group.append(child)
            groups.append(group)
    return groups


def solve_island_perimeter(data):
    grid, total = data['grid'], 0
    for r, row in enumerate(grid):
        for c, value in enumerate(row):
            if value:
                total += 4
                if r and grid[r - 1][c]:
                    total -= 2
                if c and grid[r][c - 1]:
                    total -= 2
    return total


def solve_verifying_an_alien_dictionary(data):
    rank = {c: i for i, c in enumerate(data['order'])}
    words = [tuple(rank[c] for c in word) for word in data['words']]
    return all(words[i - 1] <= words[i] for i in range(1, len(words)))


def solve_number_of_islands(data):
    return len(land_groups(data['grid']))


def solve_clone_graph(data):
    sources = {n['id']: n for n in data['nodes']}
    if data['start'] is None:
        return {'start': None, 'nodes': []}
    queue, copies = [data['start']], {}
    for at in queue:
        if at in copies:
            continue
        n = sources[at]
        copies[at] = {'id': at, 'value': n['value'], 'neighbors': n['neighbors'][:]}
        queue.extend(child for child in n['neighbors'] if child not in copies)
    return {'start': data['start'], 'nodes': [copies[i] for i in sorted(copies)]}


def solve_max_area_of_island(data):
    return max((len(group) for group in land_groups(data['grid'])), default=0)


def solve_count_sub_islands(data):
    return sum(all(data['grid1'][r][c] == 1 for r, c in group) for group in land_groups(data['grid2']))


def solve_pacific_atlantic_water_flow(data):
    grid = data['heights']
    if not grid:
        return []
    rows, columns = len(grid), len(grid[0])
    def reach(pacific):
        seen = {(r, c) for r in range(rows) for c in range(columns) if (r == 0 or c == 0) if pacific}
        if not pacific:
            seen = {(r, c) for r in range(rows) for c in range(columns) if r == rows - 1 or c == columns - 1}
        queue = list(seen)
        for r, c in queue:
            for nr, nc in neighbors(r, c, rows, columns):
                if (nr, nc) not in seen and grid[nr][nc] >= grid[r][c]:
                    seen.add((nr, nc))
                    queue.append((nr, nc))
        return seen
    return [list(cell) for cell in sorted(reach(True) & reach(False))]


def solve_surrounded_regions(data):
    board = data['board']
    if not board:
        return []
    rows, columns = len(board), len(board[0])
    safe = {(r, c) for r in range(rows) for c in range(columns) if (r in (0, rows - 1) or c in (0, columns - 1)) and board[r][c] == 'O'}
    queue = list(safe)
    for r, c in queue:
        for child in neighbors(r, c, rows, columns):
            nr, nc = child
            if board[nr][nc] == 'O' and child not in safe:
                safe.add(child)
                queue.append(child)
    return [''.join('X' if v == 'O' and (r, c) not in safe else v for c, v in enumerate(row)) for r, row in enumerate(board)]


def solve_reorder_routes_to_make_all_paths_lead_to_the_city_zero(data):
    graph = [[] for _ in range(data['n'])]
    for a, b in data['connections']:
        graph[a].append((b, 1))
        graph[b].append((a, 0))
    seen, queue, cost = {0}, [0], 0
    for at in queue:
        for child, reverse in graph[at]:
            if child not in seen:
                seen.add(child)
                queue.append(child)
                cost += reverse
    return cost


def solve_rotting_oranges(data):
    grid = [row[:] for row in data['grid']]
    rows, columns = len(grid), len(grid[0]) if grid else 0
    queue = [(r, c, 0) for r in range(rows) for c in range(columns) if grid[r][c] == 2]
    fresh = sum(v == 1 for row in grid for v in row)
    minute = 0
    for r, c, time in queue:
        for nr, nc in neighbors(r, c, rows, columns):
            if grid[nr][nc] == 1:
                grid[nr][nc] = 2
                fresh -= 1
                minute = time + 1
                queue.append((nr, nc, minute))
    return -1 if fresh else minute


def solve_walls_and_gates(data):
    grid = [row[:] for row in data['rooms']]
    rows, columns = len(grid), len(grid[0]) if grid else 0
    queue = [(r, c) for r in range(rows) for c in range(columns) if grid[r][c] == 0]
    for r, c in queue:
        for nr, nc in neighbors(r, c, rows, columns):
            if grid[nr][nc] == 2147483647:
                grid[nr][nc] = grid[r][c] + 1
                queue.append((nr, nc))
    return grid


def solve_snakes_and_ladders(data):
    board, n = data['board'], len(data['board'])
    queue, seen = [(1, 0)], {1}
    for at, distance in queue:
        if at == n * n:
            return distance
        for square in range(at + 1, min(at + 6, n * n) + 1):
            row, col = divmod(square - 1, n)
            jump = board[n - 1 - row][n - 1 - col if row % 2 else col]
            child = square if jump == -1 else jump
            if child not in seen:
                seen.add(child)
                queue.append((child, distance + 1))
    return -1


def solve_open_the_lock(data):
    blocked, target = {int(v) for v in data['deadends']}, int(data['target'])
    if 0 in blocked or target in blocked:
        return -1
    seen, queue = {0}, [(0, 0)]
    for at, distance in queue:
        if at == target:
            return distance
        for place in (1, 10, 100, 1000):
            digit = at // place % 10
            for child in (at + (-9 if digit == 9 else 1) * place, at + (9 if digit == 0 else -1) * place):
                if child not in seen and child not in blocked:
                    seen.add(child)
                    queue.append((child, distance + 1))
    return -1


def solve_find_eventual_safe_states(data):
    graph = data['graph']
    reverse, degree = [[] for _ in graph], [len(row) for row in graph]
    for at, row in enumerate(graph):
        for child in row:
            reverse[child].append(at)
    queue = [i for i, d in enumerate(degree) if not d]
    for at in queue:
        for pre in reverse[at]:
            degree[pre] -= 1
            if degree[pre] == 0:
                queue.append(pre)
    return sorted(queue)


def course_order(n, prerequisites):
    graph, degree = [[] for _ in range(n)], [0] * n
    for course, pre in prerequisites:
        graph[pre].append(course)
        degree[course] += 1
    queue = [i for i in range(n) if degree[i] == 0]
    for at in queue:
        for child in graph[at]:
            degree[child] -= 1
            if degree[child] == 0:
                queue.append(child)
    return queue


def solve_course_schedule(data):
    return len(course_order(data['numCourses'], data['prerequisites'])) == data['numCourses']


def solve_course_schedule_ii(data):
    order = course_order(data['numCourses'], data['prerequisites'])
    return order if len(order) == data['numCourses'] else []


def solve_course_schedule_iv(data):
    n = data['numCourses']
    reach = [[False] * n for _ in range(n)]
    for course, pre in data['prerequisites']:
        reach[pre][course] = True
    for mid in range(n):
        for a in range(n):
            if reach[a][mid]:
                for b in range(n):
                    reach[a][b] |= reach[mid][b]
    return [reach[a][b] for a, b in data['queries']]


def solve_check_if_move_is_legal(data):
    board, row, col, color = data['board'], data['row'], data['column'], data['color']
    opponent = 'B' if color == 'W' else 'W'
    for dr, dc in EIGHT:
        r, c, count = row + dr, col + dc, 0
        while 0 <= r < 8 and 0 <= c < 8 and board[r][c] == opponent:
            r, c, count = r + dr, c + dc, count + 1
        if count and 0 <= r < 8 and 0 <= c < 8 and board[r][c] == color:
            return True
    return False


def solve_shortest_bridge(data):
    grid, n = data['grid'], len(data['grid'])
    first = land_groups(grid)[0]
    seen, queue = set(first), [(r, c, 0) for r, c in first]
    for r, c, distance in queue:
        for nr, nc in neighbors(r, c, n, n):
            if (nr, nc) not in seen:
                if grid[nr][nc] == 1:
                    return distance
                seen.add((nr, nc))
                queue.append((nr, nc, distance + 1))
    return -1


def solve_shortest_path_in_binary_matrix(data):
    grid, n = data['grid'], len(data['grid'])
    if grid[0][0] or grid[-1][-1]:
        return -1
    queue, seen = [(0, 0, 1)], {(0, 0)}
    for r, c, distance in queue:
        if r == c == n - 1:
            return distance
        for nr, nc in neighbors(r, c, n, n, True):
            if (nr, nc) not in seen and grid[nr][nc] == 0:
                seen.add((nr, nc))
                queue.append((nr, nc, distance + 1))
    return -1


def solve_redundant_connection(data):
    sets = Sets(len(data['edges']) + 1)
    for a, b in data['edges']:
        if not sets.union(a, b):
            return [a, b]
    return None


def solve_number_of_connected_components_in_an_undirected_graph(data):
    sets, count = Sets(data['n']), data['n']
    for a, b in data['edges']:
        if sets.union(a, b):
            count -= 1
    return count


def solve_graph_valid_tree(data):
    if data['n'] == 0 or len(data['edges']) != data['n'] - 1:
        return False
    sets = Sets(data['n'])
    return all(sets.union(a, b) for a, b in data['edges'])


def solve_accounts_merge(data):
    accounts, owners = data['accounts'], {}
    sets = Sets(len(accounts))
    for i, account in enumerate(accounts):
        for email in account['emails']:
            if email in owners:
                sets.union(i, owners[email])
            else:
                owners[email] = i
    groups = {}
    for i, account in enumerate(accounts):
        group = groups.setdefault(sets.find(i), {'name': account['name'], 'emails': set()})
        group['emails'].update(account['emails'])
    result = [{'name': g['name'], 'emails': sorted(g['emails'])} for g in groups.values()]
    return sorted(result, key=lambda g: (g['name'], g['emails']))
