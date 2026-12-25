import Foundation

/// Turns the clothing probabilities of one photo into the outline of one garment.
/// Plain arithmetic on a small square grid, without UIKit or Vision, so it can be checked outside a phone.
struct GarmentMask {
  static let side = 256
  /// `auto` takes the upper garment, or everything when one garment covers the whole body.
  enum Part: String { case auto, upper, lower, all }

  /// `clothes` and `person` are 0...1 per cell, `colours` OKLab per cell. `hip` is where the hips are, 0 at the top.
  static func outline(clothes: [Float], person: [Float]?, colours: [SIMD3<Float>], hip: Float?, part: Part) -> [Float]? {
    let count = side * side
    guard clothes.count == count, colours.count == count else { return nil }
    var probability = clothes
    // Vision knows better where the person ends; the clothing model better what is skin or hair.
    if let person, person.count == count { for i in 0..<count where person[i] < 0.3 { probability[i] = 0 } }

    // Drop thin bridges and small islands: a chair behind the person, a coat on the wall.
    var solid = probability.map { $0 > 0.5 }
    var core = spread(solid, by: 2, growing: false)
    let (labels, sizes) = regions(core)
    guard let largest = sizes.max(), largest > count / 200 else { return nil }
    for i in 0..<count { core[i] = labels[i] > 0 && sizes[labels[i]] * 5 >= largest }
    let near = spread(core, by: 4, growing: true)
    for i in 0..<count where !near[i] { solid[i] = false }

    var rows = 0..<side
    if part != .all, let hip {
      let hem = waist(solid, colours, hip: hip)
      let cut = hem ?? max(1, min(side - 1, Int(hip * Float(side))))
      switch part {
      case .upper: rows = 0..<cut
      case .lower: rows = cut..<side
      default:
        // Only legs in the picture: the lower garment. No change of colour at the hips: a dress.
        if hip < 0.2 { rows = cut..<side } else if hem != nil { rows = 0..<cut }
      }
    }
    for i in 0..<count where !rows.contains(i / side) { solid[i] = false }
    guard solid.lazy.filter({ $0 }).count > count / 200 else { return nil }
    let rim = spread(solid, by: 2, growing: true)
    return (0..<count).map { rim[$0] && rows.contains($0 / side) ? probability[$0] : 0 }
  }

  /// The row near the hips where the colour changes most: the hem of the upper garment.
  private static func waist(_ solid: [Bool], _ colours: [SIMD3<Float>], hip: Float) -> Int? {
    var sums = [SIMD3<Float>](repeating: .zero, count: side + 1), counts = [Int](repeating: 0, count: side + 1)
    for y in 0..<side {
      var sum = SIMD3<Float>.zero, n = 0
      for x in 0..<side where solid[y * side + x] { sum += colours[y * side + x]; n += 1 }
      sums[y + 1] = sums[y] + sum; counts[y + 1] = counts[y] + n
    }
    let band = 12
    let low = max(band, Int((hip - 0.1) * Float(side))), high = min(side - band, Int((hip + 0.32) * Float(side)))
    var best: Float = 0.07, row: Int?
    guard low < high else { return nil }
    for y in low..<high {
      let above = counts[y] - counts[y - band], below = counts[y + band] - counts[y]
      guard above >= 60, below >= 60 else { continue }
      let change = (sums[y] - sums[y - band]) / Float(above) - (sums[y + band] - sums[y]) / Float(below)
      let score = (change * change).sum().squareRoot() * (1 - 0.8 * abs(Float(y) / Float(side) - hip))
      if score > best { best = score; row = y }
    }
    return row
  }

  /// Grows or shrinks a shape by `reach` cells in every direction.
  private static func spread(_ shape: [Bool], by reach: Int, growing: Bool) -> [Bool] {
    var out = shape
    for step in [1, side] {
      let source = out
      for i in 0..<out.count {
        let place = step == 1 ? i % side : i / side
        var found = false
        for d in -reach...reach where place + d >= 0 && place + d < side && source[i + d * step] == growing { found = true; break }
        out[i] = found ? growing : !growing
      }
    }
    return out
  }

  private static func regions(_ shape: [Bool]) -> (labels: [Int], sizes: [Int]) {
    var labels = [Int](repeating: 0, count: shape.count), sizes = [0], stack = [Int]()
    for start in 0..<shape.count where shape[start] && labels[start] == 0 {
      let id = sizes.count
      var size = 0
      labels[start] = id; stack.append(start)
      while let i = stack.popLast() {
        size += 1
        let x = i % side
        for n in [x > 0 ? i - 1 : -1, x < side - 1 ? i + 1 : -1, i - side, i + side]
        where n >= 0 && n < shape.count && shape[n] && labels[n] == 0 { labels[n] = id; stack.append(n) }
      }
      sizes.append(size)
    }
    return (labels, sizes)
  }
}
