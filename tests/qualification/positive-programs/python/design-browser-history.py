"""design-browser-history dsa-151-v1; algorithmic Python json-solve-v1."""
def solve_design_browser_history(data):
    pages, cursor, result = ([data['homepage']], 0, [])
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

def solve(data):
    return solve_design_browser_history(data)
