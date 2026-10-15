"""Actual stack algorithms; all state is per solve invocation."""
from collections import Counter, defaultdict, deque


def solve_valid_parentheses(data):
    stack = []
    match = {')': '(', ']': '[', '}': '{'}
    for c in data['text']:
        if c in '([{':
            stack.append(c)
        elif not stack or stack.pop() != match[c]:
            return False
    return not stack


def solve_baseball_game(data):
    active = []
    for token in data['rounds']:
        if token == 'C':
            active.pop()
        elif token == 'D':
            active.append(active[-1] * 2)
        elif token == '+':
            active.append(active[-1] + active[-2])
        else:
            active.append(int(token))
    return sum(active)


def solve_implement_stack_using_queues(data):
    queue, result = deque(), []
    for op in data['operations']:
        action = op['op']
        if action == 'push':
            queue.append(op['value'])
            for _ in range(len(queue) - 1):
                queue.append(queue.popleft())
            result.append(None)
        elif action == 'pop':
            result.append(queue.popleft() if queue else None)
        elif action == 'top':
            result.append(queue[0] if queue else None)
        else:
            result.append(not queue)
    return result


def solve_min_stack(data):
    stack, result = [], []
    for op in data['operations']:
        action = op['op']
        if action == 'push':
            value = op['value']
            stack.append((value, min(value, stack[-1][1]) if stack else value))
            result.append(None)
        elif action == 'pop':
            result.append(stack.pop()[0] if stack else None)
        else:
            result.append(stack[-1][0 if action == 'top' else 1] if stack else None)
    return result


def solve_evaluate_reverse_polish_notation(data):
    stack = []
    for token in data['tokens']:
        if token not in ('+', '-', '*', '/'):
            stack.append(int(token))
            continue
        b, a = stack.pop(), stack.pop()
        if token == '+':
            value = a + b
        elif token == '-':
            value = a - b
        elif token == '*':
            value = a * b
        else:
            value = (abs(a) // abs(b)) * (-1 if (a < 0) != (b < 0) else 1)
        stack.append(value)
    return stack[0]


def solve_removing_stars_from_a_string(data):
    stack = []
    for c in data['text']:
        if c == '*':
            stack.pop()
        else:
            stack.append(c)
    return ''.join(stack)


def solve_validate_stack_sequences(data):
    stack, cursor = [], 0
    popped = data['popped']
    for value in data['pushed']:
        stack.append(value)
        while stack and cursor < len(popped) and stack[-1] == popped[cursor]:
            stack.pop()
            cursor += 1
    return cursor == len(popped)


def solve_generate_parentheses(data):
    n, result = data['pairs'], []
    def visit(prefix, left, right):
        if len(prefix) == 2 * n:
            result.append(prefix)
            return
        if left < n:
            visit(prefix + '(', left + 1, right)
        if right < left:
            visit(prefix + ')', left, right + 1)
    visit('', 0, 0)
    return result


def solve_asteroid_collision(data):
    stack = []
    for body in data['bodies']:
        alive = True
        while alive and body < 0 and stack and stack[-1] > 0:
            if stack[-1] < -body:
                stack.pop()
            elif stack[-1] == -body:
                stack.pop()
                alive = False
            else:
                alive = False
        if alive:
            stack.append(body)
    return stack


def solve_daily_temperatures(data):
    a = data['temperatures']
    result, stack = [0] * len(a), []
    for i, value in enumerate(a):
        while stack and a[stack[-1]] < value:
            j = stack.pop()
            result[j] = i - j
        stack.append(i)
    return result


def solve_online_stock_span(data):
    stack, result = [], []
    for value in data['prices']:
        span = 1
        while stack and stack[-1][0] <= value:
            span += stack.pop()[1]
        stack.append((value, span))
        result.append(span)
    return result


def solve_car_fleet(data):
    distance, speed, count = 0, 1, 0
    for car in sorted(data['cars'], key=lambda c: -c['position']):
        d = data['target'] - car['position']
        if count == 0 or d * speed > distance * car['speed']:
            count += 1
            distance, speed = d, car['speed']
    return count


def solve_simplify_path(data):
    stack = []
    for part in data['path'].split('/'):
        if part == '..':
            if stack:
                stack.pop()
        elif part and part != '.':
            stack.append(part)
    return '/' + '/'.join(stack)


def solve_decode_string(data):
    stack, current, count = [], '', 0
    for c in data['encoded']:
        if c.isdigit():
            count = count * 10 + int(c)
        elif c == '[':
            stack.append((current, count))
            current, count = '', 0
        elif c == ']':
            prefix, repeats = stack.pop()
            current = prefix + current * repeats
        else:
            current += c
    return current


def solve_remove_k_digits(data):
    stack, k = [], data['k']
    for digit in data['digits']:
        while k and stack and stack[-1] > digit:
            stack.pop()
            k -= 1
        stack.append(digit)
    if k:
        del stack[-k:]
    return ''.join(stack).lstrip('0') or '0'


def solve_remove_all_adjacent_duplicates_in_string_ii(data):
    stack, k = [], data['k']
    for c in data['text']:
        if stack and stack[-1][0] == c:
            stack[-1][1] += 1
        else:
            stack.append([c, 1])
        if stack[-1][1] == k:
            stack.pop()
    return ''.join(c * count for c, count in stack)


def solve_132_pattern(data):
    stack, middle = [], float('-inf')
    for value in reversed(data['values']):
        if value < middle:
            return True
        while stack and stack[-1] < value:
            middle = stack.pop()
        stack.append(value)
    return False


def solve_maximum_frequency_stack(data):
    counts, groups = Counter(), defaultdict(list)
    maximum, result = 0, []
    for op in data['operations']:
        if op['op'] == 'push':
            value = op['value']
            counts[value] += 1
            groups[counts[value]].append(value)
            maximum = max(maximum, counts[value])
            result.append(None)
        elif maximum:
            value = groups[maximum].pop()
            counts[value] -= 1
            result.append(value)
            if not groups[maximum]:
                maximum -= 1
        else:
            result.append(None)
    return result


def solve_largest_rectangle_in_histogram(data):
    stack, best = [], 0
    for i, height in enumerate(data['heights'] + [0]):
        start = i
        while stack and stack[-1][0] > height:
            previous, start = stack.pop()
            best = max(best, previous * (i - start))
        if height > 0 and (not stack or stack[-1][0] < height):
            stack.append((height, start))
    return best
