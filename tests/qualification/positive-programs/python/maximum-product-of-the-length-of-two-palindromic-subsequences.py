"""maximum-product-of-the-length-of-two-palindromic-subsequences dsa-038-v1; algorithmic Python json-solve-v1."""
def solve_maximum_product_of_the_length_of_two_palindromic_subsequences(data):
    text = data['text']
    size = 1 << len(text)
    best = [0] * size
    for mask in range(1, size):
        subsequence = ''.join((letter for index, letter in enumerate(text) if mask & 1 << index))
        if subsequence == subsequence[::-1]:
            best[mask] = len(subsequence)
        for index in range(len(text)):
            if mask & 1 << index:
                best[mask] = max(best[mask], best[mask ^ 1 << index])
    return max((best[mask] * best[size - 1 ^ mask] for mask in range(size)), default=0)

def solve(data):
    return solve_maximum_product_of_the_length_of_two_palindromic_subsequences(data)
