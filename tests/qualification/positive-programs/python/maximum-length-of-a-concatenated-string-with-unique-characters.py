"""maximum-length-of-a-concatenated-string-with-unique-characters dsa-247-v1; algorithmic Python json-solve-v1."""
def solve_maximum_length_of_a_concatenated_string_with_unique_characters(data):
    masks = {0}
    for word in data['words']:
        if len(set(word)) != len(word):
            continue
        mask = sum((1 << ord(c) - 97 for c in word))
        masks |= {existing | mask for existing in masks if existing & mask == 0}
    return max((mask.bit_count() for mask in masks))

def solve(data):
    return solve_maximum_length_of_a_concatenated_string_with_unique_characters(data)
