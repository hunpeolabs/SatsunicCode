"""find-the-longest-valid-obstacle-course-at-each-position dsa-332-v1; algorithmic Python json-solve-v1."""
from bisect import bisect_left, bisect_right

def subsequence_lengths(values, nondecreasing=False):
    tails, lengths = ([], [])
    for value in values:
        i = bisect_right(tails, value) if nondecreasing else bisect_left(tails, value)
        if i == len(tails):
            tails.append(value)
        else:
            tails[i] = value
        lengths.append(i + 1)
    return (len(tails), lengths)

def solve_find_the_longest_valid_obstacle_course_at_each_position(data):
    return subsequence_lengths(data['values'], True)[1]

def solve(data):
    return solve_find_the_longest_valid_obstacle_course_at_each_position(data)
