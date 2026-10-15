"""Actual trie, priority-queue and stream algorithms."""
from collections import Counter, defaultdict
import heapq


def trie_insert(root, word):
    node = root
    for char in word:
        node = node.setdefault(char, {})
    node[''] = word


def trie_find(root, text):
    node = root
    for char in text:
        if char not in node:
            return None
        node = node[char]
    return node


def solve_implement_trie_prefix_tree(data):
    root, result = {}, []
    for op in data['operations']:
        if op['op'] == 'insert':
            trie_insert(root, op['word'])
            result.append(None)
        elif op['op'] == 'search':
            node = trie_find(root, op['word'])
            result.append(node is not None and node.get('') == op['word'])
        else:
            result.append(trie_find(root, op['prefix']) is not None)
    return result


def solve_design_add_and_search_words_data_structure(data):
    root, result = {}, []
    for op in data['operations']:
        if op['op'] == 'addWord':
            trie_insert(root, op['word'])
            result.append(None)
        else:
            nodes = [root]
            for char in op['pattern']:
                nodes = [child for node in nodes for key, child in node.items() if key != '' and (char == '.' or key == char)]
            result.append(any('' in node for node in nodes))
    return result


def solve_extra_characters_in_a_string(data):
    root, text = {}, data['text']
    for word in data['dictionary']:
        trie_insert(root, word)
    dp = [0] * (len(text) + 1)
    for i in range(len(text) - 1, -1, -1):
        dp[i] = 1 + dp[i + 1]
        node = root
        for j in range(i, len(text)):
            if text[j] not in node:
                break
            node = node[text[j]]
            if '' in node:
                dp[i] = min(dp[i], dp[j + 1])
    return dp[0]


def solve_word_search_ii(data):
    board, root, found = data['board'], {}, set()
    for word in data['words']:
        trie_insert(root, word)
    rows, columns = len(board), len(board[0]) if board else 0
    used = set()
    def visit(r, c, parent):
        if not 0 <= r < rows or not 0 <= c < columns or (r, c) in used or board[r][c] not in parent:
            return
        node = parent[board[r][c]]
        if '' in node:
            found.add(node.pop(''))
        used.add((r, c))
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            visit(nr, nc, node)
        used.remove((r, c))
    for r in range(rows):
        for c in range(columns):
            visit(r, c, root)
    return sorted(found)


def solve_kth_largest_element_in_a_stream(data):
    heap, k, result = [], data['k'], []
    for value in data['initial']:
        heapq.heappush(heap, value)
        if len(heap) > k:
            heapq.heappop(heap)
    for value in data['additions']:
        heapq.heappush(heap, value)
        if len(heap) > k:
            heapq.heappop(heap)
        result.append(heap[0] if len(heap) == k else None)
    return result


def solve_last_stone_weight(data):
    heap = [-v for v in data['stones']]
    heapq.heapify(heap)
    while len(heap) > 1:
        a, b = -heapq.heappop(heap), -heapq.heappop(heap)
        if a != b:
            heapq.heappush(heap, b - a)
    return -heap[0] if heap else 0


def solve_k_closest_points_to_origin(data):
    return sorted(range(len(data['points'])), key=lambda i: (sum(v * v for v in data['points'][i]), i))[:data['k']]


def solve_kth_largest_element_in_an_array(data):
    return heapq.nlargest(data['k'], data['values'])[-1]


def solve_task_scheduler(data):
    counts = Counter(data['tasks'])
    if not counts:
        return 0
    maximum = max(counts.values())
    return max(len(data['tasks']), (maximum - 1) * (data['cooldown'] + 1) + sum(c == maximum for c in counts.values()))


def solve_design_twitter(data):
    follows, posts, result = defaultdict(set), [], []
    for op in data['operations']:
        action = op['op']
        if action == 'post':
            posts.append((op['user'], op['tweet']))
            result.append(None)
        elif action in ('follow', 'unfollow'):
            if op['follower'] != op['followee']:
                if action == 'follow':
                    follows[op['follower']].add(op['followee'])
                else:
                    follows[op['follower']].discard(op['followee'])
            result.append(None)
        else:
            users = follows[op['user']] | {op['user']}
            result.append([tweet for user, tweet in reversed(posts) if user in users][:10])
    return result


def solve_minimize_deviation_in_array(data):
    a = [v * 2 if v % 2 else v for v in data['values']]
    low, best, heap = min(a), float('inf'), [-v for v in a]
    heapq.heapify(heap)
    while heap:
        value = -heapq.heappop(heap)
        best = min(best, value - low)
        if value % 2:
            break
        value //= 2
        low = min(low, value)
        heapq.heappush(heap, -value)
    return best


def subsequence_score(first, second, k, at_most=False):
    heap, total, best = [], 0, 0
    for limit, value in sorted(zip(second, first), reverse=True):
        heapq.heappush(heap, value)
        total += value
        if len(heap) > k:
            total -= heapq.heappop(heap)
        if at_most or len(heap) == k:
            best = max(best, total * limit)
    return best


def solve_maximum_subsequence_score(data):
    return subsequence_score(data['first'], data['second'], data['k'])


def solve_single_threaded_cpu(data):
    arrivals = sorted((task['enqueue'], task['duration'], i) for i, task in enumerate(data['tasks']))
    ready, result, index, time = [], [], 0, 0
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


def solve_seat_reservation_manager(data):
    returned, next_seat, result = [], 1, []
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


def solve_process_tasks_using_servers(data):
    idle = [(weight, i) for i, weight in enumerate(data['weights'])]
    heapq.heapify(idle)
    busy, result, time = [], [], 0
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


def solve_find_the_kth_largest_integer_in_the_array(data):
    return sorted(data['numbers'], key=lambda s: (len(s), s), reverse=True)[data['k'] - 1]


def solve_reorganize_string(data):
    heap = [(-count, c) for c, count in Counter(data['text']).items()]
    heapq.heapify(heap)
    previous, result = None, []
    while heap:
        count, char = heapq.heappop(heap)
        result.append(char)
        count += 1
        if previous and previous[0] < 0:
            heapq.heappush(heap, previous)
        previous = (count, char)
    return '' if previous and previous[0] < 0 else ''.join(result)


def solve_longest_happy_string(data):
    heap = [(-data[c], c) for c in 'abc' if data[c]]
    heapq.heapify(heap)
    result = []
    while heap:
        count, char = heapq.heappop(heap)
        if len(result) >= 2 and result[-1] == result[-2] == char:
            if not heap:
                break
            other_count, other = heapq.heappop(heap)
            result.append(other)
            if other_count + 1 < 0:
                heapq.heappush(heap, (other_count + 1, other))
            heapq.heappush(heap, (count, char))
        else:
            result.append(char)
            if count + 1 < 0:
                heapq.heappush(heap, (count + 1, char))
    return ''.join(result)


def solve_car_pooling(data):
    deltas = defaultdict(int)
    for trip in data['trips']:
        deltas[trip['start']] += trip['passengers']
        deltas[trip['end']] -= trip['passengers']
    total = 0
    for position in sorted(deltas):
        total += deltas[position]
        if total > data['capacity']:
            return False
    return True


def solve_find_median_from_data_stream(data):
    lower, upper, result = [], [], []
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


def solve_maximum_performance_of_a_team(data):
    return subsequence_score(data['speeds'], data['efficiencies'], data['k'], True) % 1000000007


def solve_ipo(data):
    projects, index, heap, capital = sorted(zip(data['requirements'], data['profits'])), 0, [], data['capital']
    for _ in range(data['k']):
        while index < len(projects) and projects[index][0] <= capital:
            heapq.heappush(heap, -projects[index][1])
            index += 1
        if not heap:
            break
        capital -= heapq.heappop(heap)
    return capital
