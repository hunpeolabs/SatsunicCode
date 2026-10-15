"""find-missing-observations dsa-410-v1; algorithmic Python json-solve-v1."""
def solve_find_missing_observations(data):
    missing = data['missing']
    if missing == 0:
        return []
    total = data['mean'] * (len(data['rolls']) + missing) - sum(data['rolls'])
    if not missing <= total <= 6 * missing:
        return []
    base, extra = divmod(total, missing)
    return [base + (i < extra) for i in range(missing)]

def solve(data):
    return solve_find_missing_observations(data)
