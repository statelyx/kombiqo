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

  struct Shoes {
    var outline: [Float]
    /// How sure the network is about the cells it chose, 0...1.
    var certainty: Float
    /// Length of the smallest shoe, in photo pixels.
    var length: Float
    /// Which sides of the grid the shoes run into.
    var left: Bool, right: Bool, bottom: Bool
  }

  /// The shoes around the ankles. `ankles` are photo pixels from the top left of the grid, `cell` is the size of one cell in
  /// photo pixels, `reach` how far from an ankle a shoe may lie.
  static func shoes(other: [Float], ankles: [SIMD2<Float>], cell: SIMD2<Float>, reach: Float) -> Shoes? {
    let count = side * side
    guard other.count == count, let highest = ankles.map({ $0.y }).min() else { return nil }
    var solid = other.map { $0 > 0.5 }
    let core = spread(solid, by: 1, growing: false)
    let (labels, sizes) = regions(core)
    guard let largest = sizes.max(), largest >= 200 else { return nil }
    var sums = [SIMD2<Float>](repeating: .zero, count: sizes.count)
    var low = [SIMD2<Int>](repeating: SIMD2(side, side), count: sizes.count), high = [SIMD2<Int>](repeating: SIMD2(-1, -1), count: sizes.count)
    for i in 0..<count where labels[i] > 0 {
      let at = SIMD2(i % side, i / side), id = labels[i]
      sums[id] += SIMD2(Float(at.x) + 0.5, Float(at.y) + 0.5)
      low[id] = SIMD2(min(low[id].x, at.x), min(low[id].y, at.y)); high[id] = SIMD2(max(high[id].x, at.x), max(high[id].y, at.y))
    }
    var kept = Set<Int>()
    for id in 1..<sizes.count where sizes[id] >= 200 && sizes[id] * 10 >= largest * 3 {
      let centre = sums[id] / Float(sizes[id]) * cell
      let distance = ankles.map { (($0 - centre) * ($0 - centre)).sum().squareRoot() }.min() ?? .infinity
      if distance < reach && centre.y > highest - reach / 6 { kept.insert(id) }
    }
    guard !kept.isEmpty else { return nil }
    // One cell was taken off every side above.
    let lengths = kept.map { max(Float(high[$0].x - low[$0].x + 3) * cell.x, Float(high[$0].y - low[$0].y + 3) * cell.y) }
    let longest = lengths.max() ?? 0
    let near = spread((0..<count).map { kept.contains(labels[$0]) }, by: 3, growing: true)
    var sum: Float = 0, cells = 0
    for i in 0..<count {
      solid[i] = solid[i] && near[i]
      if solid[i] { sum += other[i]; cells += 1 }
    }
    let rim = spread(solid, by: 2, growing: true)
    return Shoes(outline: (0..<count).map { rim[$0] ? other[$0] : 0 }, certainty: sum / Float(max(1, cells)),
                 length: lengths.filter { $0 > longest * 0.4 }.min() ?? 0,
                 left: (0..<side).contains { solid[$0 * side + 1] }, right: (0..<side).contains { solid[$0 * side + side - 2] },
                 bottom: (0..<side).contains { solid[(side - 2) * side + $0] })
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
