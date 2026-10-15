"""repeated-dna-sequences dsa-046-v1; algorithmic Python json-solve-v1."""
def solve_repeated_dna_sequences(data):
    dna, seen, repeated = (data['dna'], set(), set())
    for index in range(len(dna) - 9):
        sequence = dna[index:index + 10]
        if sequence in seen:
            repeated.add(sequence)
        seen.add(sequence)
    return sorted(repeated)

def solve(data):
    return solve_repeated_dna_sequences(data)
