"""unique-email-addresses dsa-012-v1; algorithmic Python json-solve-v1."""
def solve_unique_email_addresses(data):
    normalized = set()
    for email in data['emails']:
        local, domain = email.split('@')
        normalized.add(local.split('+', 1)[0].replace('.', '') + '@' + domain)
    return len(normalized)

def solve(data):
    return solve_unique_email_addresses(data)
