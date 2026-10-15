// Native outline export: source for portable SVG wordmarks, no font dependency in output.
// Run from this folder: swift -module-cache-path /private/tmp/feedcode-swift-cache export-wordmarks.swift
import Foundation
import CoreGraphics
import CoreText

let font = CTFontCreateWithName("HelveticaNeue-Light" as CFString, 48, nil)
let text = NSAttributedString(string: "feedcode", attributes: [
  NSAttributedString.Key(kCTFontAttributeName as String): font,
  NSAttributedString.Key(kCTKernAttributeName as String): -1.4
])
let line = CTLineCreateWithAttributedString(text)
let width = Int(ceil(CTLineGetTypographicBounds(line, nil, nil, nil))) + 96
func number(_ value: CGFloat) -> String { String(format: "%.3f", Double(value)) }
var paths = ""
for run in CTLineGetGlyphRuns(line) as! [CTRun] {
  let count = CTRunGetGlyphCount(run)
  var glyphs = [CGGlyph](repeating: 0, count: count)
  var positions = [CGPoint](repeating: .zero, count: count)
  CTRunGetGlyphs(run, CFRange(location: 0, length: 0), &glyphs)
  CTRunGetPositions(run, CFRange(location: 0, length: 0), &positions)
  for index in 0..<count {
    var transform = CGAffineTransform(a: 1, b: 0, c: 0, d: -1,
      tx: 72 + positions[index].x, ty: 63)
    guard let path = CTFontCreatePathForGlyph(font, glyphs[index], &transform) else { continue }
    var data = ""
    path.applyWithBlock { pointer in
      let item = pointer.pointee
      func point(_ index: Int) -> String { "\(number(item.points[index].x)) \(number(item.points[index].y))" }
      switch item.type {
      case .moveToPoint: data += "M\(point(0))"
      case .addLineToPoint: data += "L\(point(0))"
      case .addQuadCurveToPoint: data += "Q\(point(0)) \(point(1))"
      case .addCurveToPoint: data += "C\(point(0)) \(point(1)) \(point(2))"
      case .closeSubpath: data += "Z"
      @unknown default: break
      }
    }
    paths += "<path d=\"\(data)\"/>"
  }
}
for (variant, markColor, wordColor) in [
  ("dark", "#65E7C2", "#F2F7F5"),
  ("light", "#08765D", "#0C1517"),
  ("white", "#FFFFFF", "#FFFFFF"),
  ("black", "#0C1517", "#0C1517")
] {
  let svg = """
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 18 \(width) 60" fill="none">
    <title>Feedcode</title>
    <g transform="translate(10 21)"><path d="M12 39V16C12 11.58 15.58 8 20 8H35M6 23H28M28 39L39 21" stroke="\(markColor)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>
    <g fill="\(wordColor)">\(paths)</g>
  </svg>
  """
  try svg.write(toFile: "assets/feedcode-lockup-\(variant).svg", atomically: true, encoding: .utf8)
}
print("Exported 4 outlined SVG lockups (\(width) × 96)")
