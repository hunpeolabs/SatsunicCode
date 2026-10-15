"""Linked-node algorithms preserving interface identity and value semantics."""
from collections import OrderedDict, Counter, deque
import heapq


class Node:
    def __init__(self, value=0, identity=-1, next_node=None):
        self.value, self.id, self.next = value, identity, next_node


def make_chain(values):
    nodes = [Node(v, i) for i, v in enumerate(values)]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    return nodes[0] if nodes else None


def read_chain(head, identities=False):
    result = []
    while head:
        result.append(head.id if identities else head.value)
        head = head.next
    return result


def reverse_chain(head):
    previous = None
    while head:
        following = head.next
        head.next = previous
        previous, head = head, following
    return previous


def merge_chain(a, b):
    dummy = tail = Node()
    while a and b:
        if a.value <= b.value:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next


def solve_reverse_linked_list(data):
    return read_chain(reverse_chain(make_chain(data['values'])), True)


def solve_merge_two_sorted_lists(data):
    return read_chain(merge_chain(make_chain(data['a']), make_chain(data['b'])))


def solve_palindrome_linked_list(data):
    head = make_chain(data['values'])
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    back = reverse_chain(slow)
    while back:
        if head.value != back.value:
            return False
        head, back = head.next, back.next
    return True


def solve_remove_linked_list_elements(data):
    dummy = Node(next_node=make_chain(data['values']))
    before = dummy
    while before.next:
        if before.next.value == data['target']:
            before.next = before.next.next
        else:
            before = before.next
    return read_chain(dummy.next, True)


def solve_remove_duplicates_from_sorted_list(data):
    head = make_chain(data['values'])
    node = head
    while node:
        while node.next and node.next.value == node.value:
            node.next = node.next.next
        node = node.next
    return read_chain(head)


def solve_middle_of_the_linked_list(data):
    slow = fast = make_chain(data['values'])
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    return slow.id if slow else None


def solve_intersection_of_two_linked_lists(data):
    nodes = [Node(v, i) for i, v in enumerate(data['values'])]
    for i, following in enumerate(data['next']):
        nodes[i].next = nodes[following] if following is not None else None
    a = nodes[data['headA']] if data['headA'] is not None else None
    b = nodes[data['headB']] if data['headB'] is not None else None
    left, right = a, b
    while left is not right:
        left = left.next if left else b
        right = right.next if right else a
    return left.id if left else None


def solve_reorder_list(data):
    head = make_chain(data['values'])
    if not head:
        return []
    slow = fast = head
    while fast.next and fast.next.next:
        slow, fast = slow.next, fast.next.next
    back = reverse_chain(slow.next)
    slow.next = None
    front = head
    while back:
        next_front, next_back = front.next, back.next
        front.next, back.next = back, next_front
        front, back = next_front, next_back
    return read_chain(head, True)


def solve_maximum_twin_sum_of_a_linked_list(data):
    head = make_chain(data['values'])
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    back = reverse_chain(slow)
    best = float('-inf')
    while back:
        best = max(best, head.value + back.value)
        head, back = head.next, back.next
    return best


def solve_remove_nth_node_from_end_of_list(data):
    dummy = Node(next_node=make_chain(data['values']))
    lead = before = dummy
    for _ in range(data['n']):
        lead = lead.next
    while lead.next:
        lead, before = lead.next, before.next
    before.next = before.next.next
    return read_chain(dummy.next, True)


def solve_swapping_nodes_in_a_linked_list(data):
    head = make_chain(data['values'])
    first = head
    for _ in range(data['k'] - 1):
        first = first.next
    lead, second = first, head
    while lead.next:
        lead, second = lead.next, second.next
    first.value, second.value = second.value, first.value
    return read_chain(head)


def solve_lfu_cache(data):
    entries, clock, result = {}, 0, []
    for op in data['operations']:
        clock += 1
        key = op['key']
        if op['op'] == 'get':
            if key not in entries:
                result.append(-1)
            else:
                entry = entries[key]
                entry[1] += 1
                entry[2] = clock
                result.append(entry[0])
        else:
            result.append(None)
            if not data['capacity']:
                continue
            if key in entries:
                entries[key] = [op['value'], entries[key][1] + 1, clock]
            else:
                if len(entries) == data['capacity']:
                    victim = min(entries, key=lambda k: (entries[k][1], entries[k][2]))
                    del entries[victim]
                entries[key] = [op['value'], 1, clock]
    return result


def solve_copy_list_with_random_pointer(data):
    nodes, head, order = data['nodes'], data['head'], []
    while head is not None:
        order.append(head)
        head = nodes[head]['next']
    positions = {node_id: i for i, node_id in enumerate(order)}
    return {'values': [nodes[i]['value'] for i in order], 'random': [positions[nodes[i]['random']] if nodes[i]['random'] is not None else None for i in order]}


def solve_design_linked_list(data):
    dummy, size, result = Node(), 0, []
    for op in data['operations']:
        action = op['op']
        if action == 'get':
            i = op['index']
            node = dummy.next
            if i < 0 or i >= size:
                result.append(-1)
            else:
                for _ in range(i):
                    node = node.next
                result.append(node.value)
            continue
        result.append(None)
        if action == 'deleteIndex':
            i = op['index']
            if 0 <= i < size:
                before = dummy
                for _ in range(i):
                    before = before.next
                before.next = before.next.next
                size -= 1
        else:
            i = 0 if action == 'addHead' else size if action == 'addTail' else max(0, op['index'])
            if i <= size:
                before = dummy
                for _ in range(i):
                    before = before.next
                before.next = Node(op['value'], next_node=before.next)
                size += 1
    return {'results': result, 'values': read_chain(dummy.next)}


def solve_design_browser_history(data):
    pages, cursor, result = [data['homepage']], 0, []
    for op in data['operations']:
        if op['op'] == 'visit':
            del pages[cursor + 1:]
            pages.append(op['url'])
            cursor += 1
            result.append(None)
        else:
            cursor = max(0, cursor - op['steps']) if op['op'] == 'back' else min(len(pages) - 1, cursor + op['steps'])
            result.append(pages[cursor])
    return result


def solve_add_two_numbers(data):
    a, b, carry, result = data['a'], data['b'], 0, []
    for i in range(max(len(a), len(b))):
        total = carry + (a[i] if i < len(a) else 0) + (b[i] if i < len(b) else 0)
        result.append(total % 10)
        carry = total // 10
    if carry:
        result.append(carry)
    return result


def solve_linked_list_cycle(data):
    nodes = [Node(v, i) for i, v in enumerate(data['values'])]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    if nodes:
        nodes[-1].next = nodes[data['tailNext']] if data['tailNext'] is not None else None
    slow = fast = nodes[0] if nodes else None
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False


def solve_find_the_duplicate_number(data):
    a, slow, fast = data['values'], 0, 0
    while True:
        slow, fast = a[slow], a[a[fast]]
        if slow == fast:
            break
    slow = 0
    while slow != fast:
        slow, fast = a[slow], a[fast]
    return slow


def solve_swap_nodes_in_pairs(data):
    dummy = Node(next_node=make_chain(data['values']))
    before = dummy
    while before.next and before.next.next:
        first, second = before.next, before.next.next
        first.next, second.next, before.next = second.next, first, second
        before = first
    return read_chain(dummy.next, True)


def sort_chain(head):
    if not head or not head.next:
        return head
    slow, fast = head, head.next
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    right = slow.next
    slow.next = None
    return merge_chain(sort_chain(head), sort_chain(right))


def solve_sort_list(data):
    return read_chain(sort_chain(make_chain(data['values'])))


def solve_partition_list(data):
    low = low_tail = Node()
    high = high_tail = Node()
    head = make_chain(data['values'])
    while head:
        following = head.next
        head.next = None
        if head.value < data['pivot']:
            low_tail.next = head
            low_tail = head
        else:
            high_tail.next = head
            high_tail = head
        head = following
    low_tail.next = high.next
    return read_chain(low.next, True)


def solve_rotate_list(data):
    head = make_chain(data['values'])
    if not head:
        return []
    tail, n = head, 1
    while tail.next:
        tail, n = tail.next, n + 1
    k = data['k'] % n
    if not k:
        return read_chain(head, True)
    tail.next = head
    before = head
    for _ in range(n - k - 1):
        before = before.next
    head, before.next = before.next, None
    return read_chain(head, True)


def solve_reverse_linked_list_ii(data):
    dummy = Node(next_node=make_chain(data['values']))
    before = dummy
    for _ in range(data['left'] - 1):
        before = before.next
    first = before.next
    for _ in range(data['right'] - data['left']):
        moved = first.next
        first.next = moved.next
        moved.next = before.next
        before.next = moved
    return read_chain(dummy.next, True)


def solve_design_circular_queue(data):
    queue, result, capacity = deque(), [], data['capacity']
    for op in data['operations']:
        action = op['op']
        if action == 'enQueue':
            possible = len(queue) < capacity
            if possible:
                queue.append(op['value'])
            result.append(possible)
        elif action == 'deQueue':
            possible = bool(queue)
            if possible:
                queue.popleft()
            result.append(possible)
        elif action == 'Front':
            result.append(queue[0] if queue else -1)
        elif action == 'Rear':
            result.append(queue[-1] if queue else -1)
        elif action == 'isEmpty':
            result.append(not queue)
        else:
            result.append(len(queue) == capacity)
    return result


def solve_insertion_sort_list(data):
    dummy = Node()
    current = make_chain(data['values'])
    while current:
        following = current.next
        before = dummy
        while before.next and before.next.value <= current.value:
            before = before.next
        current.next, before.next = before.next, current
        current = following
    return read_chain(dummy.next)


def solve_split_linked_list_in_parts(data):
    head = make_chain(data['values'])
    base, extra = divmod(len(data['values']), data['parts'])
    result = []
    for i in range(data['parts']):
        part = []
        for _ in range(base + (i < extra)):
            part.append(head.id)
            head = head.next
        result.append(part)
    return result


def solve_lru_cache(data):
    cache, result = OrderedDict(), []
    for op in data['operations']:
        key = op['key']
        if op['op'] == 'get':
            result.append(cache[key] if key in cache else -1)
            if key in cache:
                cache.move_to_end(key)
        else:
            result.append(None)
            if data['capacity']:
                cache[key] = op['value']
                cache.move_to_end(key)
                if len(cache) > data['capacity']:
                    cache.popitem(last=False)
    return result


def solve_merge_k_sorted_lists(data):
    heads = [make_chain(a) for a in data['lists']]
    while len(heads) > 1:
        heads = [merge_chain(heads[i], heads[i + 1] if i + 1 < len(heads) else None) for i in range(0, len(heads), 2)]
    return read_chain(heads[0] if heads else None)


def solve_reverse_nodes_in_k_group(data):
    dummy = Node(next_node=make_chain(data['values']))
    before, k = dummy, data['k']
    while True:
        last = before
        for _ in range(k):
            last = last.next
            if last is None:
                return read_chain(dummy.next, True)
        after, first = last.next, before.next
        previous, current = after, first
        while current is not after:
            following = current.next
            current.next = previous
            previous, current = current, following
        before.next, before = last, first
