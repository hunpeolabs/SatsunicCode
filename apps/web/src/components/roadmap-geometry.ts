type GraphPoint = { x: number; y: number };

// The existing DSA connector is the visual reference for every roadmap surface.
export function roadmapEdge(parent: GraphPoint, node: GraphPoint) {
  return `M${parent.x + 80} ${parent.y + 58} C${parent.x + 80} ${parent.y + 100},${node.x + 80} ${node.y - 40},${node.x + 80} ${node.y}`;
}
