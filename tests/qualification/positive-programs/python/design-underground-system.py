"""design-underground-system dsa-057-v1; algorithmic Python json-solve-v1."""
def solve_design_underground_system(data):
    active, routes, result = ({}, {}, [])
    for operation in data['operations']:
        if operation['op'] == 'checkIn':
            active[operation['id']] = (operation['station'], operation['time'])
            result.append(None)
        elif operation['op'] == 'checkOut':
            station, start = active.pop(operation['id'])
            route = (station, operation['station'])
            previous = routes.get(route, {'totalTime': 0, 'tripCount': 0})
            routes[route] = {'totalTime': previous['totalTime'] + operation['time'] - start, 'tripCount': previous['tripCount'] + 1}
            result.append(None)
        else:
            route = routes.get((operation['from'], operation['to']))
            result.append(dict(route) if route else None)
    return result

def solve(data):
    return solve_design_underground_system(data)
