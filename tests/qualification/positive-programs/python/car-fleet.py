"""car-fleet dsa-105-v1; algorithmic Python json-solve-v1."""
def solve_car_fleet(data):
    distance, speed, count = (0, 1, 0)
    for car in sorted(data['cars'], key=lambda c: -c['position']):
        d = data['target'] - car['position']
        if count == 0 or d * speed > distance * car['speed']:
            count += 1
            distance, speed = (d, car['speed'])
    return count

def solve(data):
    return solve_car_fleet(data)
