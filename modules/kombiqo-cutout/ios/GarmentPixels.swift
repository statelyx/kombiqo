import Foundation

/// Plain pixel work for the studio picture. No UIKit or Vision here, so it can be compiled and
/// checked outside a phone too. `rgba` is straight (not premultiplied) 8-bit sRGB.
struct GarmentPixels {
  var rgba: [UInt8]
  let width: Int
  let height: Int

  /// Backdrops the studio service can paint behind the garment.
  static let backdrops: [(name: String, rgb: (Int, Int, Int))] = [
    ("green", (0, 200, 80)), ("blue", (30, 80, 230)), ("magenta", (230, 40, 200)),
  ]

  /// Shoes shine, and a coloured backdrop would shine in them. Grey cannot be keyed out; the phone's object cutout is used instead.
  static let shoeBackdrop = (name: "grey", rgb: (210, 210, 210))

  /// How a kind of garment is shown.
  enum Kind: String { case hung, shoes, loose }
  static let minimumSymmetry: Float = 0.85

  /// Beyond this hue difference (OKLab) the picture is no longer the same garment.
  static let maximumDrift: Float = 0.09
  /// How much the light has to vary around a place, squared, to be a print or a seam rather than a fold.
  static let foldLimit: Float = 0.006

  private static let linear: [Float] = (0..<256).map {
    let v = Float($0) / 255
    return v <= 0.04045 ? v / 12.92 : Float(pow(Double((v + 0.055) / 1.055), 2.4))
  }

  /// OKLab: lightness, green-red, blue-yellow. Distances match what the eye sees as a colour change.
  static func lab(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> SIMD3<Float> {
    let lr = linear[Int(r)], lg = linear[Int(g)], lb = linear[Int(b)]
    let l = cbrtf(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
    let m = cbrtf(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
    let s = cbrtf(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
    return SIMD3(0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
                 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
                 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)
  }

  static func rgb(_ c: SIMD3<Float>) -> (UInt8, UInt8, UInt8) {
    let l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z
    let m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z
    let s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z
    let l3 = l * l * l, m3 = m * m * m, s3 = s * s * s
    func pack(_ v: Float) -> UInt8 {
      let c = max(0, min(1, v))
      let e = c <= 0.0031308 ? 12.92 * c : 1.055 * powf(c, 1 / 2.4) - 0.055
      return UInt8(max(0, min(255, (e * 255).rounded())))
    }
    return (pack(4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3),
            pack(-1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3),
            pack(-0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3))
  }

  /// The backdrop whose colour the garment contains least, so nothing of the garment is keyed out.
  func safestBackdrop() -> String {
    var near = [Float](repeating: 0, count: 3)
    let keys = Self.backdrops.map { Self.lab(UInt8($0.rgb.0), UInt8($0.rgb.1), UInt8($0.rgb.2)) }
    for i in stride(from: 0, to: rgba.count, by: 28) where rgba[i + 3] > 200 {
      let c = Self.lab(rgba[i], rgba[i + 1], rgba[i + 2])
      for k in 0..<3 { near[k] += max(0, 1 - hypotf(c.y - keys[k].y, c.z - keys[k].z) / 0.2) }
    }
    // Green gave the most faithful pictures in testing; leave it only when the garment itself is greenish.
    let samples = Float(max(1, rgba.count / 28))
    if near[0] / samples < 0.05 { return "green" }
    return Self.backdrops[near.firstIndex(of: near.min()!)!].name
  }

  /// Half-transparent fabric would let the studio backdrop shine through and change its colour.
  mutating func solidify() {
    for i in stride(from: 3, to: rgba.count, by: 4) { rgba[i] = UInt8(max(0, min(255, (Int(rgba[i]) - 40) * 3))) }
  }

  /// An object cutout can leave white leather half transparent, or take a patch of it for the grey backdrop.
  /// Everything more than three pixels away from a real opening becomes solid; the soft rim and openings such as
  /// sandal straps stay as they are. `picture` is the same picture before it was cut.
  mutating func fillInside(from picture: GarmentPixels) {
    guard picture.width == width, picture.height == height else { return }
    let count = width * height
    let at = { (p: Int) in Self.lab(picture.rgba[p * 4], picture.rgba[p * 4 + 1], picture.rgba[p * 4 + 2]) }
    let edge = stride(from: 0, to: width, by: 3).flatMap { [at($0), at(count - width + $0)] }
    let grey = SIMD3(edge.map(\.x).sorted()[edge.count / 2], edge.map(\.y).sorted()[edge.count / 2], edge.map(\.z).sorted()[edge.count / 2])

    var seen = [Bool](repeating: false, count: count), stack = [Int]()
    for start in 0..<count where !seen[start] && rgba[start * 4 + 3] <= 40 {
      var hole = [Int](), enclosed = true, sum = SIMD3<Float>(repeating: 0)
      seen[start] = true; stack.append(start)
      while let p = stack.popLast() {
        hole.append(p); sum += at(p)
        let x = p % width, y = p / width
        if x == 0 || y == 0 || x == width - 1 || y == height - 1 { enclosed = false }
        for n in [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]
        where n >= 0 && n < count && !seen[n] && rgba[n * 4 + 3] <= 40 { seen[n] = true; stack.append(n) }
      }
      // Shadow makes the backdrop darker, never lighter or coloured: such a hole is part of the shoe.
      let mean = sum / Float(hole.count)
      guard enclosed else { continue }
      if mean.x <= grey.x + 0.05, hypotf(mean.y - grey.y, mean.z - grey.z) <= 0.04 {
        // It looks like backdrop. A pale stripe does too, but there the shoe goes on in the same colour around the hole,
        // while an opening ends at a visible edge.
        var around = [Float]()
        for p in hole {
          let x = p % width, y = p / width
          for (nx, ny) in [(x - 4, y), (x + 4, y), (x, y - 4), (x, y + 4)] where nx >= 0 && ny >= 0 && nx < width && ny < height {
            let n = ny * width + nx
            if rgba[n * 4 + 3] > 40 { let c = at(n) - mean; around.append((c.x * c.x + c.y * c.y + c.z * c.z).squareRoot()) }
          }
        }
        guard !around.isEmpty, around.sorted()[around.count / 2] < 0.06 else { continue }
      }
      for p in hole {
        for c in 0..<3 { rgba[p * 4 + c] = picture.rgba[p * 4 + c] }
        rgba[p * 4 + 3] = 255
      }
    }

    var beside = [Bool](repeating: false, count: count)
    for y in 0..<height { for x in 0..<width {
      let open = rgba[(y * width + x) * 4 + 3] <= 40
      guard open || x == 0 || y == 0 || x == width - 1 || y == height - 1 else { continue }
      for ny in max(0, y - 3)...min(height - 1, y + 3) {
        for nx in max(0, x - 3)...min(width - 1, x + 3) { beside[ny * width + nx] = true }
      }
    } }
    for p in 0..<count where !beside[p] { rgba[p * 4 + 3] = 255 }
  }

  /// The picture was taken in a studio: one even, light colour all around.
  func plainBackdrop() -> Bool {
    var edge = [SIMD3<Float>]()
    let at = { (x: Int, y: Int) in let i = (y * self.width + x) * 4; return Self.lab(self.rgba[i], self.rgba[i + 1], self.rgba[i + 2]) }
    for x in stride(from: 1, to: width - 1, by: 3) { edge.append(at(x, 1)); edge.append(at(x, height - 2)) }
    for y in stride(from: 1, to: height - 1, by: 3) { edge.append(at(1, y)); edge.append(at(width - 2, y)) }
    guard edge.count > 20 else { return false }
    let middle = SIMD3(edge.map(\.x).sorted()[edge.count / 2], edge.map(\.y).sorted()[edge.count / 2], edge.map(\.z).sorted()[edge.count / 2])
    let even = edge.filter { let c = $0 - middle; return (c.x * c.x + c.y * c.y + c.z * c.z).squareRoot() < 0.05 }.count
    return middle.x > 0.8 && even * 100 >= edge.count * 92
  }

  /// Removes the flat studio backdrop. Returns false when no clean, single garment remains.
  mutating func removeBackdrop() -> Bool {
    // The model does not hit the requested colour exactly, so measure it along the border.
    var edge = [SIMD3<Float>]()
    for x in stride(from: 2, to: width - 2, by: 3) {
      for y in [2, height - 3] { let i = (y * width + x) * 4; edge.append(Self.lab(rgba[i], rgba[i + 1], rgba[i + 2])) }
    }
    for y in stride(from: 2, to: height - 2, by: 3) {
      for x in [2, width - 3] { let i = (y * width + x) * 4; edge.append(Self.lab(rgba[i], rgba[i + 1], rgba[i + 2])) }
    }
    guard edge.count > 20 else { return false }
    let ka = edge.map(\.y).sorted()[edge.count / 2], kb = edge.map(\.z).sorted()[edge.count / 2]
    let light = edge.map(\.x).sorted()[edge.count / 2]
    let chroma = hypotf(ka, kb)
    // A grey or white backdrop cannot be told apart from pale fabric.
    guard chroma > 0.1 else { return false }
    let even = edge.filter { hypotf($0.y - ka, $0.z - kb) < 0.05 }.count
    guard even * 10 >= edge.count * 8 else { return false }

    let count = width * height
    var alpha = [Float](repeating: 0, count: count)
    for p in 0..<count {
      let i = p * 4
      var c = Self.lab(rgba[i], rgba[i + 1], rgba[i + 2])
      // A shadow on the backdrop is the same colour scaled down; undo that so shadows go too.
      if c.x < light { c *= min(2.5, light / max(0.05, c.x)) }
      // Share of backdrop colour left in this pixel, measured along the backdrop's own hue.
      let along = (c.y * ka + c.z * kb) / (chroma * chroma)
      let across = abs(c.y * kb - c.z * ka) / chroma
      let backdrop = max(0, min(1, along)) * max(0, 1 - across / 0.12)
      alpha[p] = max(0, min(1, (0.72 - backdrop) / 0.42))
    }

    // Fabric that merely resembles the backdrop stays solid: only pixels next to real backdrop may fade.
    var beside = [Bool](repeating: false, count: count)
    for y in 0..<height { for x in 0..<width where alpha[y * width + x] < 0.05 {
      // A lone matching pixel is noise or print, not backdrop.
      guard x > 0, y > 0, x < width - 1, y < height - 1 else { beside[y * width + x] = true; continue }
      let p = y * width + x
      guard alpha[p - 1] < 0.05, alpha[p + 1] < 0.05, alpha[p - width] < 0.05, alpha[p + width] < 0.05 else { continue }
      for ny in max(0, y - 4)...min(height - 1, y + 4) {
        for nx in max(0, x - 4)...min(width - 1, x + 4) { beside[ny * width + nx] = true }
      }
    } }
    // Around the hanger the backdrop shows through slits too thin for that: between its wire, clips and the waistband.
    let top = (alpha.firstIndex { $0 > 0.5 } ?? 0) / width, bottom = (alpha.lastIndex { $0 > 0.5 } ?? 0) / width
    for p in 0..<count where alpha[p] < 1 && p / width < top + (bottom - top) * 3 / 10 { beside[p] = true }
    for p in 0..<count where !beside[p] && alpha[p] >= 0.05 { alpha[p] = 1 }

    // Keep the garment, other sizeable pieces and the thin wire of a hanger's hook; drop specks.
    var label = [Int32](repeating: 0, count: count), sizes = [0], stack = [Int](), bottoms = [0], middles = [0]
    for start in 0..<count where alpha[start] > 0.5 && label[start] == 0 {
      let id = Int32(sizes.count); var size = 0, bottom = 0, left = width, right = 0
      label[start] = id; stack.append(start)
      while let p = stack.popLast() {
        size += 1
        let x = p % width
        bottom = max(bottom, p / width); left = min(left, x); right = max(right, x)
        for n in [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]
        where n >= 0 && n < count && label[n] == 0 && alpha[n] > 0.5 { label[n] = id; stack.append(n) }
      }
      sizes.append(size); bottoms.append(bottom); middles.append((left + right) / 2)
    }
    let largest = sizes.max() ?? 0
    // Reflections on the wire can cut it into short pieces: they lie above the garment, near the middle.
    let main = sizes.firstIndex(of: largest) ?? 0
    let mainTop = (label.firstIndex(of: Int32(main)) ?? 0) / width
    let kept = sizes.indices.map { k in
      k > 0 && (sizes[k] * 12 >= largest || (sizes[k] >= 12 && bottoms[k] <= mainTop + height / 40 && abs(middles[k] - middles[main]) * 10 <= width))
    }
    guard largest * 100 > count * 6, largest * 100 < count * 92 else { return false }
    for p in 0..<count {
      let i = p * 4
      if label[p] != 0, !kept[Int(label[p])] { alpha[p] = 0 }
      // Soft edge pixels must touch the kept garment.
      if label[p] == 0, alpha[p] > 0 {
        let x = p % width
        let touches = [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]
          .contains { $0 >= 0 && $0 < count && label[$0] != 0 && kept[Int(label[$0])] }
        if !touches { alpha[p] = 0 }
      }
      rgba[i + 3] = UInt8((alpha[p] * 255).rounded())
    }

    // Take the backdrop's tint out of the rim only; the garment's inside is left alone.
    for p in 0..<count where beside[p] && rgba[p * 4 + 3] > 0 {
      let i = p * 4
      var c = Self.lab(rgba[i], rgba[i + 1], rgba[i + 2])
      let along = max(0, (c.y * ka + c.z * kb) / (chroma * chroma))
      c.y -= along * ka; c.z -= along * kb
      (rgba[i], rgba[i + 1], rgba[i + 2]) = Self.rgb(c)
    }
    return true
  }

  struct Colour { var mean: SIMD3<Float>; var pixels: Int }
  func colour() -> Colour {
    var sum = SIMD3<Double>(repeating: 0), n = 0
    for i in stride(from: 0, to: rgba.count, by: 4) where rgba[i + 3] > 200 {
      let c = Self.lab(rgba[i], rgba[i + 1], rgba[i + 2])
      sum += SIMD3<Double>(Double(c.x), Double(c.y), Double(c.z)); n += 1
    }
    let k = Double(max(1, n))
    return Colour(mean: SIMD3(Float(sum.x / k), Float(sum.y / k), Float(sum.z / k)), pixels: n)
  }

  /// The mean colour of the darkest eighth of the garment, of the next one, and so on.
  private func tones() -> [SIMD3<Float>] {
    var seen = [SIMD3<Float>]()
    for y in stride(from: 0, to: height, by: 2) { for x in stride(from: 0, to: width, by: 2) {
      let i = (y * width + x) * 4
      if rgba[i + 3] > 200 { seen.append(Self.lab(rgba[i], rgba[i + 1], rgba[i + 2])) }
    } }
    guard seen.count >= 80 else { return [] }
    seen.sort { $0.x < $1.x }
    return (0..<8).map { band -> SIMD3<Float> in
      let part = seen[seen.count * band / 8..<seen.count * (band + 1) / 8]
      let sum: SIMD3<Float> = part.reduce(SIMD3<Float>(repeating: 0)) { $0 + $1 }
      return sum / Float(part.count)
    }
  }

  /// Irons on the phone. Takes out most of the light and shadow that folds make, and touches neither the weave, which is
  /// finer than a fold, nor prints and seams, which are clearer. No pixel is drawn anew, so it stays the very same garment.
  func ironed() -> GarmentPixels {
    let count = width * height, longest = Double(max(width, height))
    let fine = max(1, Int(longest * 0.0045)), broad = max(8, Int(longest * 0.08))
    var light = [Float](repeating: 0, count: count), inside = [Float](repeating: 0, count: count)
    for i in 0..<count where rgba[i * 4 + 3] > 200 {
      light[i] = Self.lab(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]).x; inside[i] = 1
    }
    /// The mean over a square around every pixel, of the garment only.
    func mean(_ values: [Float], _ reach: Int) -> [Float] {
      let row = width + 1
      var sums = [Double](repeating: 0, count: row * (height + 1)), counts = sums
      for y in 0..<height {
        var sum = 0.0, n = 0.0
        for x in 0..<width {
          let i = y * width + x
          if inside[i] > 0 { sum += Double(values[i]); n += 1 }
          sums[(y + 1) * row + x + 1] = sums[y * row + x + 1] + sum
          counts[(y + 1) * row + x + 1] = counts[y * row + x + 1] + n
        }
      }
      var out = [Float](repeating: 0, count: count)
      for y in 0..<height {
        let top = max(0, y - reach) * row, bottom = min(height, y + reach + 1) * row
        for x in 0..<width where inside[y * width + x] > 0 {
          let left = max(0, x - reach), right = min(width, x + reach + 1)
          let n = counts[bottom + right] - counts[bottom + left] - counts[top + right] + counts[top + left]
          let sum = sums[bottom + right] - sums[bottom + left] - sums[top + right] + sums[top + left]
          out[y * width + x] = Float(sum / max(1, n))
        }
      }
      return out
    }
    // A mean that follows clear edges: where the light varies much around a pixel, the pixel keeps its own.
    let calm = mean(light, fine), around = mean(calm, broad)
    let squares = mean(calm.map { $0 * $0 }, broad)
    var slope = [Float](repeating: 0, count: count), rest = slope
    for i in 0..<count where inside[i] > 0 {
      let varied = max(0, squares[i] - around[i] * around[i])
      slope[i] = varied / (varied + Self.foldLimit)
      rest[i] = around[i] * (1 - slope[i])
    }
    let slopes = mean(slope, broad), rests = mean(rest, broad)
    var out = self
    for i in 0..<count where inside[i] > 0 {
      var c = Self.lab(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2])
      let fold: Float = calm[i] - (slopes[i] * calm[i] + rests[i])
      c.x = max(0, min(1, c.x - fold * 0.85))
      (out.rgba[i * 4], out.rgba[i * 4 + 1], out.rgba[i * 4 + 2]) = Self.rgb(c)
    }
    return out
  }

  /// Pulls the studio picture back to the photographed garment's own colour.
  /// Returns how far the hue had drifted before the correction.
  mutating func lockColour(to photo: GarmentPixels, hung: Bool = false) -> Float {
    let want = photo.colour(), have = colour()
    guard want.pixels > 500, have.pixels > 500 else { return 1 }
    var shift = want.mean - have.mean
    let drift = hypotf(shift.y, shift.z)
    // Hue follows the photo; brightness only half way, because dim photos are what we are fixing.
    shift.x = max(-0.12, min(0.12, shift.x * 0.5))
    // Each tone is pulled back for itself: a dark ground may have turned blue while the pale letters on it stayed as they were.
    let wanted = photo.tones(), given = tones()
    func turn(_ light: Float) -> SIMD2<Float> {
      guard wanted.count == given.count, let first = given.first, let last = given.last else { return SIMD2(shift.y, shift.z) }
      let moves = zip(wanted, given).map { SIMD2<Float>($0.y - $1.y, $0.z - $1.z) }
      if light <= first.x { return moves[0] }
      if light >= last.x { return moves[moves.count - 1] }
      let next = max(1, given.firstIndex { $0.x >= light } ?? 1), low = given[next - 1].x, wide = given[next].x - low
      let share: Float = wide > 0.0001 ? (light - low) / wide : 0
      return moves[next - 1] * (1 - share) + moves[next] * share
    }
    // The hanger is not part of the photo and keeps its own wood colour. On a garment of nearly that colour the two
    // cannot be told apart: there everything moves together, or a patch of the chest would stay behind.
    let wood = SIMD2<Float>(0.045, 0.085)
    let distinct = hypotf(have.mean.y - wood.x, have.mean.z - wood.y) > 0.09
    for i in stride(from: 0, to: rgba.count, by: 4) where rgba[i + 3] > 0 {
      var c = Self.lab(rgba[i], rgba[i + 1], rgba[i + 2])
      let x = i / 4 % width, y = i / 4 / width
      if hung, distinct, y * 3 < height, abs(2 * x - width) * 5 < width * 2, c.x > 0.45, hypotf(c.y - wood.x, c.z - wood.y) < 0.055 { continue }
      // Leave pure white prints and deep blacks neutral.
      let tone = max(0, min(1, (0.99 - c.x) / 0.12)) * max(0, min(1, c.x / 0.2))
      let hue = turn(c.x)
      c.x += shift.x * tone; c.y += hue.x * tone; c.z += hue.y * tone
      (rgba[i], rgba[i + 1], rgba[i + 2]) = Self.rgb(c)
    }
    return drift
  }

  /// How much of the garment has another colour than most of it: prints, stripes, trims, a lining that shows.
  func contrast(hung: Bool = false) -> Float {
    var seen = [SIMD3<Float>]()
    // The hanger is not part of the garment.
    let first = hung ? height * 14 / 100 : 0
    for y in stride(from: first, to: height, by: 3) { for x in stride(from: 0, to: width, by: 3) {
      let i = (y * width + x) * 4
      if rgba[i + 3] > 200 { seen.append(Self.lab(rgba[i], rgba[i + 1], rgba[i + 2])) }
    } }
    guard seen.count > 50 else { return 0 }
    let half = seen.count / 2, main = SIMD3(seen.map(\.x).sorted()[half], seen.map(\.y).sorted()[half], seen.map(\.z).sorted()[half])
    return Float(seen.filter { abs($0.x - main.x) > 0.28 || hypotf($0.y - main.y, $0.z - main.z) > 0.07 }.count) / Float(seen.count)
  }

  /// Paints over a part of the garment with the fabric to its left and right. The studio refuses some logos; without them it
  /// can still draw the very same garment.
  mutating func cover(x0: Int, y0: Int, x1: Int, y1: Int) {
    let left = max(0, x0 - 2), right = min(width - 1, x1 + 2)
    for y in max(0, y0)..<max(0, y0, min(height, y1)) {
      let row = y * width, a = (row + left) * 4, b = (row + right) * 4, here = rgba[a + 3] > 200, there = rgba[b + 3] > 200
      guard here || there, right > left else { continue }
      for x in left...right where rgba[(row + x) * 4 + 3] > 128 {
        let share = !here ? 1 : !there ? 0 : Float(x - left) / Float(right - left)
        for k in 0..<3 { rgba[(row + x) * 4 + k] = UInt8(Float(rgba[a + k]) * (1 - share) + Float(rgba[b + k]) * share) }
      }
    }
  }

  /// Takes the shoes off a trouser leg: in every column, everything from the top of the shoe down. Both cover the same photo.
  mutating func removeShoes(_ shoes: GarmentPixels) {
    guard shoes.width == width, shoes.height == height else { return }
    for x in 0..<width {
      guard let top = (0..<height).first(where: { shoes.rgba[($0 * width + x) * 4 + 3] > 100 }) else { continue }
      for y in max(0, top - 2)..<height { rgba[(y * width + x) * 4 + 3] = 0 }
    }
  }

  /// Where the hanger's hook ends, in a trimmed picture. Nil when the top is not a thin hook but fabric.
  func hook() -> Int? {
    var x0 = width, x1 = -1
    for y in 0..<max(6, height / 33) { for x in 0..<width where rgba[(y * width + x) * 4 + 3] > 128 { x0 = min(x0, x); x1 = max(x1, x) } }
    guard x1 >= x0, (x1 - x0) * 100 <= width * 16, abs((x0 + x1) / 2 - width / 2) * 100 <= width * 15 else { return nil }
    return (x0 + x1) / 2
  }

  /// How well the left half covers the right half when folded over, 0 to 1. Tries fold lines near the middle.
  func symmetry() -> Float { fold().share }

  /// The best fold line, as a column, and how well the halves cover each other there.
  func fold() -> (share: Float, column: Int) {
    var best: Float = 0, line = width / 2
    let shown = { (x: Int, y: Int) in x >= 0 && x < self.width && self.rgba[(y * self.width + x) * 4 + 3] > 128 }
    for shift in stride(from: -width / 12, through: width / 12, by: max(1, width / 120)) {
      var both = 0, either = 0
      for y in stride(from: 0, to: height, by: 3) { for x in stride(from: 0, to: width, by: 3) {
        let here = shown(x, y), there = shown(width - 1 - x + shift, y)
        if here && there { both += 1 }
        if here || there { either += 1 }
      } }
      let share = Float(both) / Float(max(1, either))
      if share > best { best = share; line = (width - 1 + shift) / 2 }
    }
    return (best, line)
  }

  /// The picture turned around its middle, `scale` times as large. Colours are mixed with their opacity, so edges stay clean.
  private func turned(_ degrees: Double, scale: Double = 1) -> GarmentPixels {
    let c = cos(degrees * .pi / 180), s = sin(degrees * .pi / 180), w = Double(width), h = Double(height)
    let outWidth = max(1, Int((w * abs(c) + h * abs(s)) * scale)), outHeight = max(1, Int((w * abs(s) + h * abs(c)) * scale))
    var out = [UInt8](repeating: 0, count: outWidth * outHeight * 4)
    for y in 0..<outHeight { for x in 0..<outWidth {
      let dx = (Double(x) + 0.5 - Double(outWidth) / 2) / scale, dy = (Double(y) + 0.5 - Double(outHeight) / 2) / scale
      let u = dx * c + dy * s + w / 2 - 0.5, v = dy * c - dx * s + h / 2 - 0.5
      let px = Int(u.rounded(.down)), py = Int(v.rounded(.down)), fx = Float(u - Double(px)), fy = Float(v - Double(py))
      guard px >= -1, py >= -1, px < width, py < height else { continue }
      var sum = SIMD4<Float>(repeating: 0)
      for (qx, qy, share) in [(px, py, (1 - fx) * (1 - fy)), (px + 1, py, fx * (1 - fy)), (px, py + 1, (1 - fx) * fy), (px + 1, py + 1, fx * fy)]
      where qx >= 0 && qy >= 0 && qx < width && qy < height {
        let i = (qy * width + qx) * 4, a = Float(rgba[i + 3]) * share
        sum += SIMD4(Float(rgba[i]) * a, Float(rgba[i + 1]) * a, Float(rgba[i + 2]) * a, a)
      }
      guard sum.w > 0.5 else { continue }
      let i = (y * outWidth + x) * 4
      for k in 0..<3 { out[i + k] = UInt8(min(255, sum[k] / sum.w)) }
      out[i + 3] = UInt8(min(255, sum.w))
    } }
    return GarmentPixels(rgba: out, width: outWidth, height: outHeight)
  }

  /// A garment photographed at an angle, set upright: both halves then cover each other best.
  func straightened() -> GarmentPixels {
    guard let picture = trimmed(margin: 0) else { return self }
    let small = 160 / Double(max(picture.width, picture.height)), before = picture.turned(0, scale: small).trimmed(margin: 0)?.symmetry() ?? 0
    var best = before, angle = 0.0
    for degrees in stride(from: -20.0, through: 20, by: 1) where degrees != 0 {
      let share = picture.turned(degrees, scale: small).trimmed(margin: 0)?.symmetry() ?? 0
      if share > best { best = share; angle = degrees }
    }
    return best > before + 0.05 && best >= 0.93 ? picture.turned(angle) : self
  }

  /// Takes the light of a shop's plain ground off the rim of a garment, where the cut leaves a pale line around dark cloth.
  mutating func removeRim(of ground: SIMD3<Float>) {
    let w = width, h = height, reach = max(3, max(w, h) / 260)
    // How many steps every pixel is away from the outside, up to a little more than the rim.
    var depth = [UInt8](repeating: 0, count: w * h)
    for i in 0..<w * h where rgba[i * 4 + 3] > 20 { depth[i] = 255 }
    var front = [Int]()
    for y in 0..<h { for x in 0..<w where depth[y * w + x] == 255 {
      let outside = (x > 0 && depth[y * w + x - 1] == 0) || (x < w - 1 && depth[y * w + x + 1] == 0) || (y > 0 && depth[(y - 1) * w + x] == 0) || (y < h - 1 && depth[(y + 1) * w + x] == 0)
      if outside || x == 0 || y == 0 || x == w - 1 || y == h - 1 { front.append(y * w + x) }
    } }
    var ring = [[Int]]()
    for step in 1...reach + 3 {
      for i in front { depth[i] = UInt8(step) }
      ring.append(front)
      var next = [Int]()
      for i in front { for n in [i % w > 0 ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w] where n >= 0 && n < depth.count && depth[n] == 255 {
        depth[n] = 254; next.append(n)
      } }
      front = next
    }
    // From the inside outwards, so that every pixel finds clean cloth next to it.
    for step in stride(from: reach, through: 1, by: -1) { for i in ring[step - 1] {
      let x = i % w, y = i / w
      var cloth = SIMD3<Float>(repeating: 0), count: Float = 0
      for v in max(0, y - 2)...min(h - 1, y + 2) { for u in max(0, x - 2)...min(w - 1, x + 2) {
        let n = v * w + u
        if depth[n] > UInt8(step), rgba[n * 4 + 3] > 128 { cloth += SIMD3(Float(rgba[n * 4]), Float(rgba[n * 4 + 1]), Float(rgba[n * 4 + 2])); count += 1 }
      } }
      guard count > 0 else { continue }
      cloth /= count
      let away = ground - cloth, size = (away * away).sum()
      // Pale cloth on a pale ground has no rim that could be seen.
      guard size > 3600 else { continue }
      let here = SIMD3(Float(rgba[i * 4]), Float(rgba[i * 4 + 1]), Float(rgba[i * 4 + 2])) - cloth
      let share: Float = max(0, min(1, (here * away).sum() / size))
      guard share > 0.08 else { continue }
      for k in 0..<3 { rgba[i * 4 + k] = UInt8(max(0, min(255, cloth[k]))) }
      rgba[i * 4 + 3] = UInt8(Float(rgba[i * 4 + 3]) * (1 - share))
    } }
  }

  /// The colour of the ground along the border, as red, green and blue numbers.
  func ground() -> SIMD3<Float> {
    var edge = [SIMD3<Float>]()
    let at = { (x: Int, y: Int) in let i = (y * self.width + x) * 4; return SIMD3(Float(self.rgba[i]), Float(self.rgba[i + 1]), Float(self.rgba[i + 2])) }
    for x in stride(from: 1, to: width - 1, by: 3) { edge.append(at(x, 1)); edge.append(at(x, height - 2)) }
    for y in stride(from: 1, to: height - 1, by: 3) { edge.append(at(1, y)); edge.append(at(width - 2, y)) }
    guard !edge.isEmpty else { return SIMD3(repeating: 255) }
    return SIMD3(edge.map(\.x).sorted()[edge.count / 2], edge.map(\.y).sorted()[edge.count / 2], edge.map(\.z).sorted()[edge.count / 2])
  }

  /// Whether the garment runs out of the picture: a close-up of the fabric or a cropped photo.
  func touchesEdge() -> Bool {
    let shown = { (x: Int, y: Int) in self.rgba[(y * self.width + x) * 4 + 3] > 128 }
    let sides = (0..<height).filter { shown(0, $0) || shown(width - 1, $0) }.count
    let ends = (0..<width).filter { shown($0, 0) || shown($0, height - 1) }.count
    return sides * 50 > height || ends * 50 > width
  }

  /// Shops also show clothes lying flat or on an invisible body. Puts such a garment on our own hanger, so that it hangs
  /// next to the others. `clips`: the hanger holds a waistband from the front; otherwise its shoulders go into the collar.
  /// Nil when the shape is not one whole garment seen from the front. `loose` also takes one that lies at an angle or has a
  /// folded sleeve, and holds it in the middle of its top edge: the real product comes before a perfect pose.
  func hung(on hanger: GarmentPixels, clips: Bool, loose: Bool = false) -> GarmentPixels? {
    guard let picture = trimmed(margin: 0), let rail = hanger.trimmed(margin: 0), picture.pieces() == 1 else { return nil }
    var (share, axis) = picture.fold()
    guard loose || share >= Self.minimumSymmetry else { return nil }
    let shown = { (x: Int, y: Int) in picture.rgba[(y * picture.width + x) * 4 + 3] > 128 }
    /// The part of a row around the fold line that belongs to the garment.
    func span(_ y: Int) -> (Int, Int)? {
      let inside = (0..<picture.width).filter { shown($0, y) }
      guard let first = inside.first, let last = inside.last, first <= axis, last >= axis else { return nil }
      return (first, last)
    }
    let depth = clips ? picture.height / 25 : picture.height / 28
    if share < Self.minimumSymmetry {
      let top = (0..<picture.width).filter { shown($0, max(1, depth)) }
      if let first = top.first, let last = top.last { axis = (first + last) / 2 }
    }
    let scale: Double, drop: Int
    var opening: Neck?
    if clips {
      guard let (left, right) = span(max(1, depth)) else { return nil }
      let across = Double(min(axis - left, right - axis) * 2)
      guard across >= Double(picture.width) * 0.25 else { return nil }
      scale = across * 0.78 / (Double(rail.width) * 0.70)
      drop = depth / 2 - Int(Double(rail.height) * 0.88 * scale)
    } else {
      var found = picture.neck(around: axis)
      if found == nil, let (left, right) = span(max(1, depth)) {
        // Straps, a hood or a wide neckline: the hanger goes behind the middle of the top edge.
        let half = min(max(min(axis - left, right - axis), picture.width / 13), picture.width * 17 / 100)
        found = Neck(left: axis - half, right: axis + half, top: depth, edges: [])
      }
      guard let neck = found else { return nil }
      // Seated as on a shop rail: the middle rises out of the collar, the arms go down inside it and end behind its edges.
      opening = neck
      axis = (neck.left + neck.right) / 2
      scale = Double(neck.right - neck.left) * 1.34 / Double(rail.width)
      drop = neck.top - Int(Double(neck.right - neck.left) * (neck.edges.isEmpty ? 0.2 : 0.33) + Double(rail.height) * 0.477 * scale)
    }
    let w = Int(Double(rail.width) * scale), h = Int(Double(rail.height) * scale)
    guard w > 8, h > 8 else { return nil }
    // The middle of the stem, where every hanger of ours is held.
    let x0 = axis - w / 2, lift = max(0, -drop), wide = max(0, -x0, x0 + w - picture.width)
    let outWidth = picture.width + 2 * wide, outHeight = picture.height + lift
    var out = [Float](repeating: 0, count: outWidth * outHeight * 4)
    // Colours are mixed with their opacity, so see-through pixels do not darken an edge.
    func lay(_ x: Int, _ y: Int, _ c: SIMD4<Float>) {
      guard x >= 0, y >= 0, x < outWidth, y < outHeight, c.w > 0 else { return }
      let i = (y * outWidth + x) * 4, rest = 1 - c.w
      for k in 0..<4 { out[i + k] = c[k] + out[i + k] * rest }
    }
    func at(_ p: GarmentPixels, _ x: Int, _ y: Int) -> SIMD4<Float> {
      let i = (min(max(y, 0), p.height - 1) * p.width + min(max(x, 0), p.width - 1)) * 4, a = Float(p.rgba[i + 3]) / 255
      return SIMD4(Float(p.rgba[i]) / 255 * a, Float(p.rgba[i + 1]) / 255 * a, Float(p.rgba[i + 2]) / 255 * a, a)
    }
    func layHanger() {
      for y in 0..<h { for x in 0..<w {
        let u = (Double(x) + 0.5) / scale - 0.5, v = (Double(y) + 0.5) / scale - 0.5
        let fx = Float(u - u.rounded(.down)), fy = Float(v - v.rounded(.down)), px = Int(u.rounded(.down)), py = Int(v.rounded(.down))
        let upper = at(rail, px, py) * (1 - fx) + at(rail, px + 1, py) * fx, lower = at(rail, px, py + 1) * (1 - fx) + at(rail, px + 1, py + 1) * fx
        lay(x + x0 + wide, y + drop + lift, upper * (1 - fy) + lower * fy)
      } }
    }
    if !clips { layHanger() }
    // The bar that joins both arms, where the garment is open that far down.
    if let opening, let bar = opening.bar {
      let half = opening.size * 0.042, colours = (light: SIMD3<Float>(0.99, 0.86, 0.71), dark: SIMD3<Float>(0.78, 0.55, 0.36))
      for y in Int(bar - half)...Int(bar + half) {
        let across: Float = (Float(y) - bar) / half, edge: Float = max(0, min(1, half - abs(Float(y) - bar) + 0.5))
        let dim: Float = max(0, min(1, across * across * 0.55 + across * 0.35))
        let tone: SIMD3<Float> = colours.light + (colours.dark - colours.light) * dim
        for x in opening.left...opening.right { lay(x + wide, y + lift, SIMD4(tone.x, tone.y, tone.z, 1) * edge) }
      }
    }
    let behind = out
    // Where the garment begins in every column.
    let heads: [Int] = (0..<picture.width).map { x -> Int in
      let first: Int? = (0..<picture.height).first { picture.rgba[($0 * picture.width + x) * 4 + 3] > 128 }
      return first ?? 0
    }
    // Where the arms begin in every column. The back of the collar does not stand up behind them: it lies under the hanger.
    let arms: [Int] = (0..<outWidth).map { x -> Int in
      let first: Int? = (max(0, drop + lift)..<outHeight).first { behind[($0 * outWidth + x) * 4 + 3] > 0.5 }
      return first ?? 0
    }
    // Nothing hides the arms beside a collar that stands up, so there they end.
    if let opening, opening.high {
      for y in max(0, opening.top + lift)..<outHeight { for x in 0..<outWidth where x - wide < opening.left || x - wide > opening.right {
        for k in 0..<4 { out[(y * outWidth + x) * 4 + k] = 0 }
      } }
    }
    for y in 0..<picture.height { for x in 0..<picture.width {
      var colour = at(picture, x, y)
      if let opening {
        let share = opening.share(x, y)
        if share > 0 {
          let i = ((y + lift) * outWidth + x + wide) * 4, wood = min(1, behind[i + 3])
          // The hanger throws a soft shadow on the back of the garment below it, the collar one on the wood beside it.
          var shade: Float = 0
          let reach = max(2, Int(opening.size * 0.075))
          for step in stride(from: 1, through: 4, by: 1) {
            let above = y + lift - step * reach / 4, aside = x + wide - step * reach / 8
            if above >= 0, aside >= 0 { shade += behind[(above * outWidth + aside) * 4 + 3] / 4 }
          }
          let dark = 1 - 0.55 * shade * share
          colour = SIMD4(colour.x * dark, colour.y * dark, colour.z * dark, colour.w)
          let tuck = 1 - 0.38 * max(0, 1 - opening.depth(x, y) / (opening.size * 0.07))
          if wood > 0 { for k in 0..<3 { out[i + k] *= tuck } }
          colour *= 1 - share * wood
          if y + lift < arms[x + wide] + 2, y < opening.top + opening.edges.count / 3 { colour *= 1 - share }
        }
      }
      if let opening, y < opening.top + opening.edges.count / 3 {
        // The front of the collar bends over the arms in a soft curve instead of ending in a point.
        let out = -opening.depth(x, y), bend = opening.size * 0.16
        if out > -0.5, out < bend {
          let nearest: Int = x * 2 < opening.left + opening.right ? opening.left : opening.right
          let edge: Int = min(outWidth - 1, max(0, nearest + wide))
          let fall: Float = max(0, Float(arms[edge] - lift - opening.top)) * 0.85
          let near: Float = 1 - max(0, out) / bend
          // The outline is evened out, so that a ragged cut leaves no teeth at the tip.
          let calm = max(1, (opening.right - opening.left) / 24)
          let part = heads[max(0, x - calm)...min(picture.width - 1, x + calm)].map { min(opening.top, $0) }
          let start: Float = Float(part.reduce(0, +)) / Float(part.count)
          let line: Float = start + fall * near * near
          colour *= max(0, min(1, Float(y) - line + 1))
        }
      }
      lay(x + wide, y + lift, colour)
    } }
    if clips { layHanger() }
    var bytes = [UInt8](repeating: 0, count: out.count)
    for i in stride(from: 0, to: out.count, by: 4) where out[i + 3] > 0 {
      for k in 0..<3 { bytes[i + k] = UInt8(min(255, max(0, out[i + k] / out[i + 3] * 255)).rounded()) }
      bytes[i + 3] = UInt8(min(255, out[i + 3] * 255).rounded())
    }
    return GarmentPixels(rgba: bytes, width: outWidth, height: outHeight).trimmed()
  }

  /// How wide trousers are at the knee and at the hem, as shares of the hips. Empty when they are not seen from top to bottom.
  func legs() -> [Double] {
    var wide = [Int](repeating: 0, count: height)
    for y in 0..<height { for x in 0..<width where rgba[(y * width + x) * 4 + 3] > 128 { wide[y] += 1 } }
    let high = (wide.lastIndex { $0 > 0 } ?? 0) + 1
    guard high > 60 else { return [] }
    // A hanger or its clips above the waist are much narrower than the waist.
    guard let most = wide.max(), let waist = wide.firstIndex(where: { $0 * 100 > most * 55 }) else { return [] }
    let length = Double(high - waist)
    func at(_ share: Double) -> Double { Double(wide[min(high - 1, waist + Int(length * share))]) }
    let hips = max(at(0.15), at(0.2), at(0.25))
    guard hips > 0, length > hips * 1.7 else { return [] }
    return [at(0.6) / hips, at(0.88) / hips]
  }

  /// Where a garment is open at the neck.
  struct Neck {
    var left: Int, right: Int, top: Int
    /// The inner edges of the collar in every row from `top` on. Empty when the collar is closed.
    var edges: [(left: Float, right: Float)]
    /// The row in which the bar of the hanger shows, when the garment is open that far down.
    var bar: Float?
    /// A collar that stands up like a tube: nothing beside it hides the arms of the hanger.
    var high = false
    var size: Float { Float(right - left) }
    /// How far inside the opening a place is, in pixels; negative on the front of the garment.
    func depth(_ x: Int, _ y: Int) -> Float {
      guard !edges.isEmpty, y - top < edges.count else { return -1 }
      let row = edges[max(0, y - top)]
      return min(Float(x) - row.left, row.right - Float(x))
    }
    /// 1 inside the opening, 0 on the front of the garment, with a soft edge between.
    func share(_ x: Int, _ y: Int) -> Float { max(0, min(1, depth(x, y) + 0.5)) }
  }

  /// Finds the collar in a trimmed picture that hangs or lies upright. Its corners are the highest points on both sides of
  /// the middle; near them its inner edges begin, which are followed downwards by the line they draw on the back.
  func neck(around axis: Int) -> Neck? {
    let shown = { (x: Int, y: Int) in self.rgba[(y * self.width + x) * 4 + 3] > 128 }
    let reach = width / 4
    guard axis - reach > 0, axis + reach < width, height > 40 else { return nil }
    let tops = (0..<width).map { x in (0..<height / 3).first { shown(x, $0) } ?? height }
    let low = max(1, height / 120)
    /// The outermost column on one side that is about as high as the highest one there.
    func corner(_ side: Int) -> Int {
      let columns = (width / 40...reach).map { axis + side * $0 }, peak = columns.map { tops[$0] }.min() ?? 0
      return columns.last { tops[$0] <= peak + low } ?? axis
    }
    let left = corner(-1), right = corner(1), size = right - left
    guard size * 100 >= width * 10, size * 100 <= width * 46 else { return nil }
    let top = max(tops[left], tops[right])
    guard top < height / 6, abs(tops[left] - tops[right]) * 3 < size else { return nil }
    // A roll neck or a stand-up collar goes straight down like a tube, and may be closed at the front.
    let below = min(height - 1, top + size * 45 / 100), row = (0..<width).filter { shown($0, below) }
    guard let first = row.first, let last = row.last else { return nil }
    let rows = min(height - top - 3, size)
    let tube = (last - first) * 100 < size * 130
    if rows < 12 { return Neck(left: left, right: right, top: top, edges: [], high: tube) }

    // Lightness, evened out a little. Dark cloth is spread more, so that it shows its lines as clearly as pale cloth.
    var lights = [Float](repeating: 0, count: size * 2 * (rows + 4))
    let from = left - size / 2, wide = size * 2
    func light(_ x: Int, _ y: Int) -> Float {
      let u = max(0, min(wide - 1, x - from)), v = max(0, min(rows + 3, y - top))
      return lights[v * wide + u]
    }
    for v in 0..<rows + 4 { for u in 0..<wide {
      var sum: Float = 0, count: Float = 0
      for y in max(0, top + v - 1)...min(height - 1, top + v + 1) { for x in max(0, from + u - 1)...max(0, min(width - 1, from + u + 1)) where shown(x, y) {
        let i = (y * width + x) * 4
        sum += Self.lab(rgba[i], rgba[i + 1], rgba[i + 2]).x; count += 1
      } }
      lights[v * wide + u] = count > 0 ? (sum / count).squareRoot() : 0
    } }
    /// The clearest line from near a corner downwards that only leads inwards, one column for each row.
    func edge(_ corner: Int, _ side: Int) -> (path: [Float], clear: Float) {
      let across = size * 62 / 100, step = 3, start = max(3, size / 5), gap = max(2, size / 50)
      var cost = [Float](repeating: .infinity, count: across), back = [[Int]](), seen = [[Float]]()
      for k in 0..<min(across, start) { cost[k] = Float(k) / Float(start) * 0.6 }
      for r in 0..<rows {
        let y = top + r
        var clear = [Float]()
        for k in 0..<across {
          let x = corner + side * k
          let sideways: Float = abs(light(x + gap, y) - light(x - gap, y))
          let downwards: Float = abs(light(x, y + gap) - light(x, y - gap))
          clear.append(shown(x, y) && shown(x - side * gap, y) ? sideways + downwards * 0.5 : 0)
        }
        let strongest: Float = max(0.03, clear.max() ?? 0)
        var next = [Float](repeating: .infinity, count: across), came = [Int](repeating: 0, count: across)
        for k in 0..<across { for move in 0...step where k - move >= 0 {
          // Without a clear line the edge leads gently inwards.
          let bend: Float = abs(Float(move) - 0.3) * 0.1, sum: Float = cost[k - move] - clear[k] / strongest + bend
          if sum < next[k] { next[k] = sum; came[k] = k - move }
        } }
        cost = next; back.append(came); seen.append(clear)
      }
      var k = cost.indices.min { cost[$0] < cost[$1] } ?? 0, path = [Float](repeating: 0, count: rows), sum: Float = 0
      for r in stride(from: rows - 1, through: 0, by: -1) { path[r] = Float(corner + side * k); sum += seen[r][k]; k = back[r][k] }
      // Evened out, because a collar has no steps.
      let calm = max(1, size / 24)
      let even = path.indices.map { r -> Float in
        let part = path[max(0, r - calm)...min(rows - 1, r + calm)]
        return part.reduce(0, +) / Float(part.count)
      }
      return (even, sum / Float(rows))
    }
    let near = edge(left, 1), far = edge(right, -1), at = max(1, size / 10)
    var neck = Neck(left: Int(near.path[at]), right: Int(far.path[at]), top: top, edges: (0..<rows).map { (near.path[$0], far.path[$0]) })
    guard neck.right - neck.left > size / 3 else { return Neck(left: left, right: right, top: top, edges: [], high: tube) }
    if tube {
      // The inside of a stand-up collar lies in its own shade. Without that there is only the front, up to its rim.
      let aside = max(3, size / 10)
      var inside: Float = 0, outside: Float = 0
      for r in size / 12..<rows where near.path[r] + Float(size) * 0.25 < far.path[r] {
        inside += light(Int(near.path[r]) + aside, top + r) + light(Int(far.path[r]) - aside, top + r)
        outside += light(Int(near.path[r]) - aside, top + r) + light(Int(far.path[r]) + aside, top + r)
      }
      guard inside > 0, inside < outside * 0.97 else { return Neck(left: left, right: right, top: top, edges: [], high: true) }
      neck.high = true
    }
    let bar = Int(neck.size * 0.86)
    if bar + 2 < rows, neck.edges[bar].right - neck.edges[bar].left > neck.size * 0.4 { neck.bar = Float(top + bar) }
    return neck
  }

  /// Number of separate sizeable things. Two shoes in side view overlap and count as one.
  func pieces() -> Int {
    var seen = [Bool](repeating: false, count: width * height), sizes = [Int](), stack = [Int]()
    for start in 0..<seen.count where !seen[start] && rgba[start * 4 + 3] > 128 {
      var size = 0
      seen[start] = true; stack.append(start)
      while let p = stack.popLast() {
        size += 1
        let x = p % width
        for n in [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]
        where n >= 0 && n < seen.count && !seen[n] && rgba[n * 4 + 3] > 128 { seen[n] = true; stack.append(n) }
      }
      sizes.append(size)
    }
    let largest = sizes.max() ?? 0
    return sizes.filter { $0 * 12 >= largest }.count
  }

  /// Empty columns on one side, so that `x` ends up in the middle.
  func centred(on x: Int) -> GarmentPixels {
    let left = max(0, width - 1 - 2 * x), right = max(0, 2 * x - width + 1)
    var out = [UInt8](); out.reserveCapacity((width + left + right) * height * 4)
    for y in 0..<height {
      out += [UInt8](repeating: 0, count: left * 4)
      out += rgba[(y * width * 4)..<((y + 1) * width * 4)]
      out += [UInt8](repeating: 0, count: right * 4)
    }
    return GarmentPixels(rgba: out, width: width + left + right, height: height)
  }

  /// A finished product picture, or nil when it would not look like one in a shop: clothes hang straight on a hanger
  /// whose hook ends in the top middle, shoes are one pair seen from the side.
  /// `loose` takes the real product as it was photographed, also when its pose is not like that.
  func productPicture(_ kind: Kind, loose: Bool = false) -> GarmentPixels? {
    guard let picture = trimmed() else { return nil }
    if loose {
      guard picture.pieces() <= (kind == .shoes ? 2 : 1) else { return nil }
      if kind != .hung { return picture }
      return picture.hook().map(picture.centred)
    }
    switch kind {
    case .hung:
      guard let hook = picture.hook(), picture.symmetry() >= Self.minimumSymmetry else { return nil }
      return picture.centred(on: hook)
    case .shoes:
      return picture.pieces() == 1 && picture.width * 10 >= picture.height * 8 ? picture : nil
    case .loose:
      return picture
    }
  }

  /// Moves two shoes that stand far apart next to each other.
  func closingGap() -> GarmentPixels {
    let limit = max(3, width / 20)
    var kept = [Int](), empty = 0
    for x in 0..<width {
      empty = (0..<height).contains { rgba[($0 * width + x) * 4 + 3] > 40 } ? 0 : empty + 1
      if empty <= limit { kept.append(x) }
    }
    var out = [UInt8](); out.reserveCapacity(kept.count * height * 4)
    for y in 0..<height { for x in kept { out += rgba[((y * width + x) * 4)..<((y * width + x + 1) * 4)] } }
    return GarmentPixels(rgba: out, width: kept.count, height: height)
  }

  /// Tight crop around what is visible.
  func trimmed(margin: Int = 4) -> GarmentPixels? {
    var x0 = width, y0 = height, x1 = -1, y1 = -1
    for y in 0..<height { for x in 0..<width where rgba[(y * width + x) * 4 + 3] > 20 {
      x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y)
    } }
    guard x1 > x0, y1 > y0 else { return nil }
    x0 = max(0, x0 - margin); y0 = max(0, y0 - margin); x1 = min(width - 1, x1 + margin); y1 = min(height - 1, y1 + margin)
    let w = x1 - x0 + 1, h = y1 - y0 + 1
    var out = [UInt8](); out.reserveCapacity(w * h * 4)
    for y in y0...y1 { out += rgba[((y * width + x0) * 4)..<((y * width + x1 + 1) * 4)] }
    return GarmentPixels(rgba: out, width: w, height: h)
  }
}
