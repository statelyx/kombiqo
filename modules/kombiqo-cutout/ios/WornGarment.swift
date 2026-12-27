import Foundation

/// How a garment looks when somebody wears it: without its hanger, and a jacket with an open front. For outfits, where the
/// pieces are dressed over each other. Works on finished product pictures; nothing is drawn, so the garment stays the same.
extension GarmentPixels {
  /// `axis`: the middle of the body as a column; `body`: how wide the body is without sleeves.
  struct Worn { var picture: GarmentPixels; var axis: Int; var body: Int }

  private func shown(_ x: Int, _ y: Int) -> Bool { x >= 0 && y >= 0 && x < width && y < height && rgba[(y * width + x) * 4 + 3] > 128 }
  private func tone(_ x: Int, _ y: Int) -> SIMD3<Float> { let i = (y * width + x) * 4; return Self.lab(rgba[i], rgba[i + 1], rgba[i + 2]) }
  /// How many pixels of a row belong to the picture.
  private func filled(_ y: Int) -> Int { (0..<width).reduce(0) { $0 + (shown($1, y) ? 1 : 0) } }
  /// The part of a row around a column that belongs to the picture.
  private func run(_ y: Int, around axis: Int) -> (Int, Int)? {
    guard shown(axis, y) else { return nil }
    var left = axis, right = axis
    while shown(left - 1, y) { left -= 1 }
    while shown(right + 1, y) { right += 1 }
    return (left, right)
  }

  /// Trousers and skirts: everything above the waistband goes, and with it the hanger. What the clips leave lies under the top.
  func wornLegs() -> Worn? {
    guard var picture = trimmed(margin: 0) else { return nil }
    if picture.hook() != nil {
      let rows = (picture.height / 5..<picture.height * 2 / 5).map(picture.filled).sorted(), usual = rows[rows.count / 2]
      var top = picture.height * 3 / 10
      while top > 0, picture.filled(top - 1) * 2 > usual { top -= 1 }
      guard top > picture.height / 25, top < picture.height * 3 / 10 else { return nil }
      for i in 0..<(top + 1) * picture.width { picture.rgba[i * 4 + 3] = 0 }
      guard let cut = picture.trimmed(margin: 0) else { return nil }
      picture = cut
    }
    picture = picture.withoutWaistLabel()
    let row = max(1, picture.height / 40), across = (0..<picture.width).filter { picture.shown($0, row) }
    guard let first = across.first, let last = across.last, last - first > picture.width / 3 else { return nil }
    return Worn(picture: picture, axis: (first + last) / 2, body: last - first)
  }

  /// The size label at the back of the waistband looks out above the front. The back ends below it then.
  private func withoutWaistLabel() -> GarmentPixels {
    let middle = width / 2, deep = height / 18
    var cloth = [SIMD3<Float>]()
    for y in stride(from: deep * 2, to: deep * 4, by: 4) { for x in stride(from: width / 4, to: width * 3 / 4, by: 6) where shown(x, y) { cloth.append(tone(x, y)) } }
    guard !cloth.isEmpty else { return self }
    let usual = SIMD3(cloth.map(\.x).sorted()[cloth.count / 2], cloth.map(\.y).sorted()[cloth.count / 2], cloth.map(\.z).sorted()[cloth.count / 2])
    // Rows in which a stretch near the middle has quite another colour than the cloth.
    let rows = (0..<deep).filter { y in (middle - width / 8..<middle + width / 8).filter { x in
      guard shown(x, y) else { return false }
      let d = tone(x, y) - usual
      return (d * d).sum() > 0.04
    }.count > width / 25 }
    guard let last = rows.last, last > 1 else { return self }
    var out = self
    for x in width / 8..<width * 7 / 8 { let t = Double(x - middle) / Double(width * 3 / 8), end = Double(last + 3) * min(1, 1.25 * (1 - t * t)); for y in 0..<max(0, Int(end)) { out.rgba[(y * width + x) * 4 + 3] = 0 } }
    return out
  }

  /// Tops, dresses and jackets.
  func wornTop(jacket: Bool = false) -> Worn? {
    guard var picture = trimmed(margin: 0) else { return nil }
    if picture.hook() != nil {
      guard let bare = picture.withoutHanger(), let cut = bare.trimmed(margin: 0) else { return nil }
      picture = cut
    }
    let axis = picture.fold().column
    // Sleeves that lie against the body make a row too wide, an open front too narrow. Somewhere above the hem the body stands alone.
    let least = picture.width * 38 / 100, rows = (picture.height / 2..<picture.height * 97 / 100).compactMap { y in picture.run(y, around: axis).map { $0.1 - $0.0 } }.filter { $0 > least }.sorted()
    let alone = rows.isEmpty ? 0 : rows[rows.count / 20]
    return Worn(picture: picture, axis: axis, body: alone > 0 && alone < picture.width * (jacket ? 57 : 63) / 100 ? alone : picture.width * 53 / 100)
  }

  private func withoutHanger() -> GarmentPixels? {
    let middle = width / 2, reach = width / 8
    /// The first row in which the hanger is more than its hook.
    guard let start = (0..<height / 3).first(where: { y in (middle - reach...middle + reach).filter { shown($0, y) }.count * 100 > width * 9 }) else { return nil }
    let stem = (middle - reach...middle + reach).filter { shown($0, start) }, centre = (stem.first! + stem.last!) / 2
    var samples = [SIMD3<Float>]()
    for y in start + height / 100..<start + height / 40 { for x in stride(from: centre - width / 30, through: centre + width / 30, by: 2) where shown(x, y) { samples.append(tone(x, y)) } }
    guard samples.count > 12 else { return nil }
    func median(_ all: [SIMD3<Float>]) -> SIMD3<Float> { SIMD3(all.map(\.x).sorted()[all.count / 2], all.map(\.y).sorted()[all.count / 2], all.map(\.z).sorted()[all.count / 2]) }
    let wood = median(samples)
    var cloth = [SIMD3<Float>]()
    for y in stride(from: height / 2, to: height * 7 / 10, by: 6) { for x in stride(from: centre - width / 6, to: centre + width / 6, by: 6) where shown(x, y) { cloth.append(tone(x, y)) } }
    guard !cloth.isEmpty else { return nil }
    /// Wood keeps its hue in light and shade; only its lightness changes.
    func away(_ c: SIMD3<Float>) -> Float { let da = c.y - wood.y, db = c.z - wood.z, dl = (c.x - wood.x) * 0.35; return (da * da + db * db + dl * dl).squareRoot() }
    func strength(_ c: SIMD3<Float>) -> Float { (c.y * c.y + c.z * c.z).squareRoot() }
    func turn(_ c: SIMD3<Float>) -> Float { let d = abs(atan2f(c.z, c.y) - atan2f(wood.z, wood.y)); return min(d, 2 * .pi - d) }
    let usual = median(cloth), apart = away(usual), alike = apart < 0.035, reachOfWood = min(0.062, apart * 0.55)
    // In the shade of the collar wood is dark, but still of its own hue. Of no use when the cloth has that hue too.
    let hueTells = strength(usual) < 0.02 || turn(usual) > 0.5
    func wooden(_ c: SIMD3<Float>) -> Bool { !alike && (away(c) < reachOfWood || hueTells && strength(c) > 0.035 && turn(c) < 0.25) }
    if !alike, let bare = withoutCap(from: start, centre: centre, wooden: wooden) { return bare }
    // A pattern may hold the colour of wood too. Then only the inside of the neck is searched for the hanger.
    let patterned = cloth.filter(wooden).count * 40 > cloth.count
    let heads: [Int] = (0..<width).map { x in (0..<height / 2).first { shown(x, $0) } ?? height / 2 }

    /// Where the cloth begins beside the hanger: outwards from the middle, the arm falls until the collar rises next to it.
    func corner(_ side: Int) -> (Int, Int)? {
      var lowest = centre, x = centre + side * max(3, width / 60)
      while abs(x - centre) < width * 3 / 10, x > 2, x < width - 3 {
        if !alike {
          // Two columns in a row that start with cloth.
          let cloth = (1...3).allSatisfy { step in let at = x + side * step, y = min(heads[at] + 4, height - 1); return heads[at] < height / 2 && !wooden(tone(at, y)) }
          if cloth, heads[x] > start + height / 60 { break }
        } else {
          if heads[x] >= heads[lowest] { lowest = x }
          if heads[lowest] - heads[x] > max(3, height / 250) { x = lowest; break }
          if abs(x - centre) > width / 16, abs(heads[x + side * 2] - heads[x]) > height / 40 { break }
        }
        x += side
      }
      guard abs(x - centre) < width * 3 / 10 else { return nil }
      let next = (0...max(4, width / 80)).map { min(max(x + side * $0, 0), width - 1) }
      let peak = next.min { heads[$0] < heads[$1] }!
      return (peak, heads[peak])
    }
    guard let (left, leftTop) = corner(-1), let (right, rightTop) = corner(1), right - left > width / 14, abs(leftTop - rightTop) < height / 18 else { return nil }
    let span = Double(right - left)
    /// The back of the collar, between its two ends.
    func rim(_ x: Int) -> Double { let t = (Double(x - left) / span) * 2 - 1; return Double(leftTop) + (Double(rightTop) - Double(leftTop)) * (t + 1) / 2 + span * 0.095 * (1 - t * t) }

    var out = self
    let highest = min(leftTop, rightTop)
    for y in 0..<min(height, Int(Double(max(leftTop, rightTop)) + span * 0.12) + 2) { for x in 0..<width {
      let i = (y * width + x) * 4 + 3
      if x > left, x < right { let over = Double(y) - rim(x); if over < 0 { out.rgba[i] = 0 } else if over < 1.5, out.rgba[i] > 0 { out.rgba[i] = UInt8(Double(out.rgba[i]) * over / 1.5) } }
      else if y < highest - 1 { out.rgba[i] = 0 }
    } }
    // Below the rim the hanger becomes the inside of the garment.
    let beside = max(3, width / 60), x0 = max(0, left - beside), x1 = min(width - 1, right + beside), y0 = max(0, highest), y1 = min(height - 1, highest + Int(span * 1.15)), w = x1 - x0 + 1, h = y1 - y0 + 1
    guard w > 8, h > 8 else { return nil }
    var mask = [Bool](repeating: false, count: w * h)
    for y in 0..<h { for x in 0..<w {
      let px = x + x0, py = y + y0, below = Double(py) - rim(px)
      guard below >= 0 || px <= left || px >= right else { continue }
      if !shown(px, py) { mask[y * w + x] = px > left && px < right && below < span * 0.45 } else { mask[y * w + x] = wooden(tone(px, py)) }
    } }
    if patterned {
      var hanger = [Bool](repeating: false, count: w * h)
      // The bar across the neck is hidden from the arms by the collar, but lies inside the neck like them.
      for y in 0..<h { for x in 0..<w where mask[y * w + x] {
        let px = x + x0, below = Double(y + y0) - rim(px), t = (Double(px - left) / span) * 2 - 1
        if !shown(px, y + y0) || px > left && px < right && below < span * 0.45 * (1 - t * t) { hanger[y * w + x] = true }
      } }
      mask = hanger
    }
    // A label sewn into the neck: a small upright box of another colour, near the middle and with cloth all around it.
    let foreign = (0..<w * h).map { i -> Bool in
      let px = i % w + x0, py = i / w + y0, below = Double(py) - rim(px)
      guard px > left, px < right, below > 1, below < span * 0.7, !mask[i], shown(px, py) else { return false }
      let d = tone(px, py) - usual
      return (d * d).sum() > 0.0144
    }
    var seen = foreign.map { !$0 }
    for first in 0..<w * h where !seen[first] {
      var patch = [first], next = 0, x2 = first % w, x3 = x2, y2 = first / w, y3 = y2
      seen[first] = true
      while next < patch.count {
        let i = patch[next], x = i % w, y = i / w
        next += 1; x2 = min(x2, x); x3 = max(x3, x); y2 = min(y2, y); y3 = max(y3, y)
        for (qx, qy) in [(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)] where qx >= 0 && qy >= 0 && qx < w && qy < h && !seen[qy * w + qx] { seen[qy * w + qx] = true; patch.append(qy * w + qx) }
      }
      let across = Double(x3 - x2 + 1), down = Double(y3 - y2 + 1), off = abs(Double(x2 + x3) / 2 + Double(x0) - Double(left + right) / 2)
      if across > span * 0.07, across < span * 0.42, down > span * 0.03, down < span * 0.35, off < span * 0.2, Double(patch.count) > across * down * 0.7 { for i in patch { mask[i] = true } }
    }
    let grow = max(2, width / 150)
    var wide = mask
    for y in 0..<h { for x in 0..<w where mask[y * w + x] {
      for dy in -grow...grow { for dx in -grow...grow where x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h {
        let px = x + dx + x0, py = y + dy + y0
        if px > left, px < right, Double(py) >= rim(px) { wide[(y + dy) * w + x + dx] = true } else if shown(px, py), rgba[(py * width + px) * 4 + 3] > 200, !(px > left && px < right) { wide[(y + dy) * w + x + dx] = true }
      } }
    } }
    func known(_ x: Int, _ y: Int) -> Bool { x >= 0 && y >= 0 && x < w && y < h && !wide[y * w + x] && rgba[((y + y0) * width + x + x0) * 4 + 3] > 220 && (x + x0 <= left || x + x0 >= right || Double(y + y0) >= rim(x + x0)) }
    // Each pixel is mixed from the nearest cloth around it; from below counts most, that is the inside of the back.
    let ways: [(Int, Int, Float)] = [(0, 1, 2.2), (-1, 0, 0.7), (1, 0, 0.7), (0, -1, 0.7), (1, 1, 1.2), (-1, 1, 1.2)]
    var colours = [SIMD3<Float>](repeating: .zero, count: w * h)
    for y in 0..<h { for x in 0..<w where wide[y * w + x] {
      var sum = SIMD3<Float>.zero, weight: Float = 0
      for (dx, dy, share) in ways {
        var step = 1
        while step < h, x + dx * step >= 0, x + dx * step < w, y + dy * step < h, y + dy * step >= 0, !known(x + dx * step, y + dy * step) { step += 1 }
        guard known(x + dx * step, y + dy * step) else { continue }
        let i = ((y + dy * step + y0) * width + x + dx * step + x0) * 4, much = share / Float(step * step)
        sum += SIMD3(Float(rgba[i]), Float(rgba[i + 1]), Float(rgba[i + 2])) * much; weight += much
      }
      guard weight > 0 else { continue }
      colours[y * w + x] = sum / weight
    } }
    let soft = max(2, width / 200)
    for y in 0..<h { for x in 0..<w where wide[y * w + x] && colours[y * w + x] != .zero {
      var sum = SIMD3<Float>.zero, count: Float = 0
      for dy in stride(from: -soft, through: soft, by: 1) { for dx in stride(from: -soft, through: soft, by: 1) where x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h && wide[(y + dy) * w + x + dx] { let c = colours[(y + dy) * w + x + dx]; if c != .zero { sum += c; count += 1 } } }
      let c = sum / max(1, count), i = ((y + y0) * width + x + x0) * 4, over = Double(y + y0) - rim(x + x0), inside = x + x0 > left && x + x0 < right
      for k in 0..<3 { out.rgba[i + k] = UInt8(max(0, min(255, c[k]))) }
      out.rgba[i + 3] = inside ? UInt8(max(0, min(1, over / 1.5)) * 255) : max(out.rgba[i + 3], 220)
    } }
    return out
  }

  /// A high collar hides the hanger: only its top looks out above the back of the collar, and perhaps its tips at the sides.
  /// They can simply go, everything below is the garment itself.
  private func withoutCap(from start: Int, centre: Int, wooden: (SIMD3<Float>) -> Bool) -> GarmentPixels? {
    func wood(_ x: Int, _ y: Int) -> Bool { shown(x, y) && wooden(tone(x, y)) }
    var ends = [Int: Int](), deepest = 0, highest = height
    for side in [-1, 1] {
      var x = centre + (side < 0 ? 0 : 1), missed = 0
      while abs(x - centre) < width / 4, x > 0, x < width - 1, missed < 4 {
        // From its first pixel down to the last one of wood.
        if let first = (start..<start + height / 8).first(where: { shown(x, $0) }), let from = (first..<first + 4).first(where: { wood(x, $0) }) {
          var y = from, gap = 0
          while y + gap < height / 2, gap < 4 { if wood(x, y + gap) { y += gap + 1; gap = 0 } else { gap += 1 } }
          ends[x] = y; deepest = max(deepest, y); highest = min(highest, y); missed = 0
        } else { missed += 1 }
        x += side
      }
    }
    let columns = ends.keys.sorted()
    guard columns.count > width / 14, deepest - highest < height / 50, deepest < start + height / 10 else { return nil }
    // Straight below it cloth begins, without a hole and without more wood.
    let under = height / 25, places = columns.flatMap { x in stride(from: ends[x]! + 3, to: ends[x]! + under, by: 3).map { (x, $0) } }
    guard places.filter({ !shown($0.0, $0.1) || wood($0.0, $0.1) }).count * 25 < places.count else { return nil }
    var out = self
    for x in 0..<width { for y in 0..<highest where ends[x] == nil && abs(x - centre) < width / 10 && !(columns.first!...columns.last!).contains(x) && y < start { out.rgba[(y * width + x) * 4 + 3] = 0 } }
    for x in max(0, columns.first! - 3)...min(width - 1, columns.last! + 3) { let near = ends[x] ?? ends[columns.min { abs($0 - x) < abs($1 - x) }!]!; for y in 0..<min(height, near + 2) { out.rgba[(y * width + x) * 4 + 3] = 0 } }
    // The tips: wood at the outline, no longer than a finger.
    for y in start..<height / 4 { for (first, side) in [(0, 1), (width - 1, -1)] {
      guard var x = stride(from: first, to: centre, by: side).first(where: { out.shown($0, y) }) else { continue }
      let from = x
      while abs(x - from) < width / 12, wood(x, y) || wood(x + side, y) { x += side }
      if x != from, abs(x - from) < width / 12 { for at in stride(from: from - 2 * side, through: x + side, by: side) where at >= 0 && at < width { out.rgba[(y * width + at) * 4 + 3] = 0 } }
    } }
    return out
  }

  /// The highest point of the collar on both sides of the middle, and the first row of cloth in every column.
  private func collar(axis: Int) -> (left: Int, right: Int, tops: [Int]) {
    let tops = (0..<width).map { x in (0..<height / 3).first { shown(x, $0) } ?? height / 3 }, near = max(1, width / 5)
    return ((max(0, axis - near)..<axis).min { tops[$0] < tops[$1] } ?? axis, (axis + 1..<min(width, axis + near)).min { tops[$0] < tops[$1] } ?? axis, tops)
  }
  /// A jacket worn open: its two fronts fall away from the neck. Expects a picture without its hanger.
  func opened(axis: Int) -> (picture: GarmentPixels, axis: Int) {
    let (left, right, tops) = collar(axis: axis), ends = frontEdges(axis: axis, left: left, right: right, top: min(tops[left], tops[right]))
    let angle = 4.4 * Double.pi / 180, room = Int(Double(height) * tan(angle)) + 24, neck = Double(tops[left])
    let outWidth = width + 2 * room, outHeight = height + 24
    var out = [UInt8](repeating: 0, count: outWidth * outHeight * 4)
    for side in [-1, 1] {
      let turn = -Double(side) * angle, c = cos(turn), s = sin(turn), shift = Double(side) * Double(width) / 100
      for y in 0..<outHeight { for x in 0..<outWidth {
        let dx = Double(x - room - axis) - shift, dy = Double(y) - neck
        let u = c * dx + s * dy + Double(axis), v = -s * dx + c * dy + neck
        guard u >= 0, v >= 0, u < Double(width - 1), v < Double(height - 1) else { continue }
        let px = Int(u), py = Int(v), fx = u - Double(px), fy = v - Double(py), edge = side < 0 ? Double(ends.left[py]) - u : u - Double(ends.right[py])
        guard edge > -0.5 else { continue }
        var sum = SIMD4<Double>.zero
        for (qx, qy, share) in [(px, py, (1 - fx) * (1 - fy)), (px + 1, py, fx * (1 - fy)), (px, py + 1, (1 - fx) * fy), (px + 1, py + 1, fx * fy)] {
          let i = (qy * width + qx) * 4, a = Double(rgba[i + 3]) * share
          sum += SIMD4(Double(rgba[i]) * a, Double(rgba[i + 1]) * a, Double(rgba[i + 2]) * a, a)
        }
        let cover = min(1, edge + 0.5), alpha = sum.w * cover
        guard alpha > 1 else { continue }
        let i = (y * outWidth + x) * 4, before = Double(out[i + 3]) / 255 * (1 - alpha / 255), all = alpha / 255 + before
        for k in 0..<3 { out[i + k] = UInt8(max(0, min(255, (sum[k] / sum.w * alpha / 255 + Double(out[i + k]) * before) / all))) }
        out[i + 3] = UInt8(min(255, all * 255))
      } }
    }
    return (GarmentPixels(rgba: out, width: outWidth, height: outHeight), axis + room)
  }

  /// In every row, where the left front ends and the right one begins. Inside the neck they follow the lapels, below it the middle.
  private func frontEdges(axis: Int, left: Int, right: Int, top: Int) -> (left: [Int], right: [Int]) {
    let begin = min(height - 1, top + max(3, height / 60)), step = max(2, width / 160)
    /// The edge of one lapel from the collar down, as far as it can be seen, as distances from the middle.
    func follow(_ from: Int, _ side: Int) -> [Int] {
      func change(_ x: Int, _ y: Int) -> Float {
        guard shown(x - step, y), shown(x + step, y) else { return 0 }
        let d = tone(x - step, y) - tone(x + step, y)
        return (d * d).sum().squareRoot()
      }
      var path = [Int](), x = from + side * max(2, width / 100), missed = 0
      for y in begin..<height * 7 / 10 where (axis - x) * side > step {
        let options = (-1...max(3, width / 200)).map { x + side * $0 }.filter { (axis - $0) * side >= 0 }
        guard let best = options.max(by: { change($0, y) - Float(abs($0 - x)) * 0.0015 < change($1, y) - Float(abs($1 - x)) * 0.0015 }) else { break }
        if change(best, y) > 0.035 { x = best; missed = 0 } else { missed += 1 }
        path.append(abs(axis - x))
        if missed > height / 22 { path.removeLast(missed); break }
      }
      return path
    }
    // Both lapels are cut alike, so the one that can be followed further tells both.
    let one = follow(left, 1), other = follow(right, -1)
    var path = one.count >= other.count ? one : other
    if path.count < height / 25 { let deep = abs(right - left); path = (0..<max(1, deep)).map { (right - left) / 2 * (deep - $0) / max(1, deep) } }
    let half = path.last ?? 0, close = max(1, height / 12)
    path += (0..<close).map { half * (close - $0) / close }
    var narrowest = path.first ?? 0
    let falling = path.map { narrowest = min(narrowest, $0); return narrowest }, around = max(2, height / 60)
    let smooth = falling.indices.map { i -> Int in let part = falling[max(0, i - around)...min(falling.count - 1, i + around)]; return part.reduce(0, +) / part.count }
    let reach = (0..<height).map { y in y < begin ? smooth.first ?? 0 : y - begin < smooth.count ? smooth[y - begin] : 0 }
    return (reach.map { axis - $0 }, reach.map { axis + $0 })
  }

  /// Ready to be shown: cropped, with an empty border for its shadow. Sizes are told in widths of the body. `line` is the
  /// shoulder line: how far below the top the cloth begins, at the places LINE in src/dress.ts, first left, then right;
  /// `hem`: how far down the body reaches, sleeves may be longer. `sleeves`: the last row in which something hangs beside the body with a gap in between,
  /// not counting the end, where a curved hem parts too.
  func framed(axis: Int, body: Int) -> (picture: GarmentPixels, wide: Double, tall: Double, axis: Double, edge: Double, line: [Double], hem: Double, sleeves: Double)? {
    guard body > 0, let left = (0..<width).first(where: { x in (0..<height).contains { rgba[($0 * width + x) * 4 + 3] > 20 } }), let cut = trimmed(margin: 0) else { return nil }
    let border = max(cut.width, cut.height) * 6 / 100, w = cut.width + 2 * border, h = cut.height + 2 * border, unit = Double(body)
    var out = [UInt8](repeating: 0, count: w * h * 4)
    for y in 0..<cut.height { let from = y * cut.width * 4, to = ((y + border) * w + border) * 4; out.replaceSubrange(to..<to + cut.width * 4, with: cut.rgba[from..<from + cut.width * 4]) }
    let line = [-1.0, 1.0].flatMap { side in [0.2, 0.25, 0.3, 0.35, 0.4, 0.45].map { at -> Double in
      let x = axis - left + Int((side * at * unit).rounded())
      return Double((0..<cut.height).first { cut.shown(x, $0) } ?? cut.height) / unit
    } }
    let hanging = (0..<cut.height * 3 / 4).last { y in (0..<cut.width).filter { cut.shown($0, y) && !cut.shown($0 - 1, y) }.count > 1 } ?? 0
    let beside = axis - left - body * 12 / 100, hem = Double((0..<cut.height).last { cut.shown(beside, $0) } ?? cut.height) / unit
    return (GarmentPixels(rgba: out, width: w, height: h), Double(cut.width) / unit, Double(cut.height) / unit, Double(axis - left) / Double(cut.width), Double(border) / unit, line, hem, Double(hanging) / unit)
  }

  /// The far side of the jacket, in the shade behind the person. Only the part between the ends of the collar: its
  /// shoulders and cuffs would show beside the fronts that fell away.
  func lining(axis: Int) -> GarmentPixels {
    var out = self
    let (left, right, _) = collar(axis: axis), room = width / 100
    for y in 0..<height { for x in 0..<width {
      let i = (y * width + x) * 4
      if x < left - room || x > right + room || y > height * 3 / 4 { out.rgba[i + 3] = 0 } else { for k in 0..<3 { out.rgba[i + k] = UInt8(Int(out.rgba[i + k]) * 72 / 100) } }
    } }
    return out
  }
}
