"""search-in-rotated-sorted-array-ii dsa-129-v1; algorithmic Python json-solve-v1."""
def rotated_search(a, target, duplicates=False):
    low, high = (0, len(a) - 1)
    while low <= high:
        mid = (low + high) // 2
        if a[mid] == target:
            return mid
        if duplicates and a[low] == a[mid] == a[high]:
            low += 1
            high -= 1
        elif a[low] <= a[mid]:
            if a[low] <= target < a[mid]:
                high = mid - 1
            else:
                low = mid + 1
        elif a[mid] < target <= a[high]:
            low = mid + 1
        else:
            high = mid - 1
    return -1

def solve_search_in_rotated_sorted_array_ii(data):
    return rotated_search(data['values'], data['target'], True) >= 0

def solve(data):
    return solve_search_in_rotated_sorted_array_ii(data)
