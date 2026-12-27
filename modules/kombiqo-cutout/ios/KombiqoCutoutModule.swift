import ExpoModulesCore
import Vision
import CoreImage
import UIKit

public class KombiqoCutoutModule: Module {
  public func definition() -> ModuleDefinition {
    Name("KombiqoCutout")

    // No network: the networks shipped with the app, Vision's classifier and text recognition.
    AsyncFunction("analyzeImage") { (source: String, part: String?) -> [String: Any] in
      let image = try loadImage(source, longestSide: 1280)
      let handler = VNImageRequestHandler(cgImage: image, options: [:])
      let classify = VNClassifyImageRequest()
      try? handler.perform([classify])
      let labels: [[String: Any]] = (classify.results ?? []).filter { $0.confidence >= 0.65 }.prefix(12).map {
        ["label": $0.identifier, "confidence": Double($0.confidence)]
      }
      let recognize = VNRecognizeTextRequest()
      recognize.recognitionLevel = .accurate
      recognize.usesLanguageCorrection = false
      try? handler.perform([recognize])
      let text = (recognize.results ?? []).compactMap { observation -> String? in
        guard let candidate = observation.topCandidates(1).first, candidate.confidence >= 0.7 else { return nil }
        return String(candidate.string.prefix(120))
      }
      // Look at the garment only. Without a cutout, take the middle of the photo for the colour and all of it for the kind.
      let person = hasPerson(handler)
      var garment: GarmentPixels?
      if #available(iOS 17.0, *) { garment = try? cutGarment(image, person: person, pair: true, part: GarmentMask.Part(rawValue: part ?? "") ?? .auto) }
      let whole = CGRect(x: 0, y: 0, width: image.width, height: image.height)
      let box = garment?.bounds ?? whole
      let read = (try? readGarment(image, garment: garment, box: box)) ?? (kinds: [], traits: [:])
      let middle = whole.insetBy(dx: whole.width * 0.3, dy: whole.height * 0.25)
      var plain = garment
      if plain == nil { plain = try? pixels(of: image) }
      let samples = plain?.samples(24, in: garment == nil ? middle : box) ?? []
      return ["labels": labels, "text": Array(text.prefix(30)), "pixels": samples, "kinds": read.kinds, "traits": read.traits, "legs": person ? [] : garment?.legs() ?? [], "person": person]
    }

    // Everything the person in a mirror photo wears, already cut out. Empty when nobody is in the photo.
    AsyncFunction("readOutfit") { (source: String) -> [[String: Any]] in
      try readOutfit(loadImage(source, longestSide: 1536))
    }

    Function("isSupported") { () -> Bool in
      if #available(iOS 17.0, *) { return true }
      return false
    }

    // A copied product picture often has no ground. Saved as a photo that ground could turn black, which hides dark clothes.
    AsyncFunction("onWhite") { (source: String) -> String in
      let image = try loadImage(source, longestSide: 1536)
      let area = CGRect(x: 0, y: 0, width: image.width, height: image.height)
      let format = UIGraphicsImageRendererFormat()
      format.scale = 1
      format.opaque = true
      let flat = UIGraphicsImageRenderer(size: area.size, format: format).image { context in
        UIColor.white.setFill()
        context.fill(area)
        UIImage(cgImage: image).draw(in: area)
      }
      guard let data = flat.jpegData(compressionQuality: 0.95) else { throw CutoutError("Fotoğraf hazırlanamadı.") }
      return "data:image/jpeg;base64," + data.base64EncodedString()
    }

    // Expo runs synchronous AsyncFunction bodies on a background queue.
    AsyncFunction("removeBackground") { (source: String, pair: Bool, part: String?) -> String in
      guard #available(iOS 17.0, *) else {
        throw CutoutError("Arka plan temizleme için iOS 17 veya üzeri gerekir.")
      }
      // Normalize orientation and bound memory use before inference.
      let photo = try loadImage(source, longestSide: 1536)
      let person = hasPerson(VNImageRequestHandler(cgImage: photo, options: [:]))
      // A bag cannot be told apart from the person carrying it. Shoes can, when they are clearly visible.
      if person && part == "object" {
        if pair, let figure = Figure(photo), let shoes = cutShoes(photo, figure: figure)?.garment.trimmed(margin: 0)?.closingGap(),
           let png = cgImage(from: shoes).flatMap({ UIImage(cgImage: $0).pngData() }) {
          return "data:image/png;base64," + png.base64EncodedString()
        }
        throw CutoutError("Fotoğrafta kişi görünüyor. Bu ürünü tek başına çekilmiş bir fotoğraftan ekle.")
      }
      let garment = try cutGarment(photo, person: person, pair: pair, part: GarmentMask.Part(rawValue: part ?? "") ?? .auto)
      guard let trimmed = garment.trimmed(margin: 0), let image = cgImage(from: trimmed), let png = UIImage(cgImage: image).pngData() else {
        throw CutoutError("Temizlenen fotoğraf oluşturulamadı.")
      }
      return "data:image/png;base64," + png.base64EncodedString()
    }

    // A shop's own studio picture needs no drawing: it is only cut out, and put on our hanger when it has none. Empty when
    // the photo is not such a picture. `pose` 0 asks for a plain ground and an upright garment, 1 also takes a coloured
    // ground and sets a slanted garment upright, 2 takes the product however it lies.
    AsyncFunction("productPicture") { (source: String, kind: String, hanger: String?, clips: Bool?, pose: Int?) -> String in
      try photographed(source, kind: kind, hanger: hanger, clips: clips ?? false, pose: pose ?? 0, iron: false)
    }

    // The same with its folds ironed out on the phone, for a garment nobody wears.
    AsyncFunction("ironPicture") { (source: String, kind: String, hanger: String?, clips: Bool?, pose: Int?) -> String in
      try photographed(source, kind: kind, hanger: hanger, clips: clips ?? false, pose: pose ?? 0, iron: true)
    }

    // The garment as it is worn in an outfit: without its hanger, a jacket with an open front and its lining apart. Empty when
    // that cannot be told from the picture.
    AsyncFunction("wornPicture") { (picture: String, part: String) -> [String: [String: Any]] in
      let product = try pixels(of: loadImage(picture, longestSide: 900))
      guard let worn = part == "legs" ? product.wornLegs() : product.wornTop(jacket: part == "jacket") else { return [:] }
      func told(_ garment: GarmentPixels, axis: Int) -> [String: Any]? {
        guard let made = garment.framed(axis: axis, body: worn.body), part == "legs" || (0.4...0.6).contains(made.axis), let image = cgImage(from: made.picture), let png = UIImage(cgImage: image).pngData() else { return nil }
        return ["image": "data:image/png;base64," + png.base64EncodedString(), "wide": made.wide, "tall": made.tall, "axis": made.axis, "edge": made.edge, "line": made.line, "hem": made.hem, "sleeves": made.sleeves]
      }
      guard part == "jacket" else { return told(worn.picture, axis: worn.axis).map { ["front": $0] } ?? [:] }
      let open = worn.picture.opened(axis: worn.axis)
      guard let front = told(open.picture, axis: open.axis), let back = told(worn.picture.lining(axis: worn.axis), axis: worn.axis) else { return [:] }
      return ["front": front, "back": back]
    }

    // The cutout without its lettering, for a garment whose logo the studio refuses. Empty when there is none to cover.
    AsyncFunction("coverLogos") { (cutout: String) -> String in
      let photo = try loadImage(cutout, longestSide: 1024), request = VNRecognizeTextRequest()
      request.recognitionLevel = .accurate
      try VNImageRequestHandler(cgImage: photo, options: [:]).perform([request])
      let boxes = (request.results ?? []).map(\.boundingBox)
      guard !boxes.isEmpty else { return "" }
      var garment = try pixels(of: photo)
      let w = CGFloat(garment.width), h = CGFloat(garment.height)
      for box in boxes {
        // A logo's picture usually stands next to its lettering.
        let room = box.height * h * 0.5
        garment.cover(x0: Int(box.minX * w - room), y0: Int((1 - box.maxY) * h - room), x1: Int(box.maxX * w + room), y1: Int((1 - box.minY) * h + room))
      }
      guard let image = cgImage(from: garment), let png = UIImage(cgImage: image).pngData() else { return "" }
      return "data:image/png;base64," + png.base64EncodedString()
    }

    // Small JPEG of the cleaned garment on a flat backdrop. Nothing of the room leaves the phone.
    AsyncFunction("prepareForPress") { (cutout: String, kind: String) -> [String: String] in
      var garment = try pixels(of: loadImage(cutout, longestSide: 1024))
      garment.solidify()
      let shoes = GarmentPixels.Kind(rawValue: kind) == .shoes
      let name = shoes ? GarmentPixels.shoeBackdrop.name : garment.safestBackdrop()
      guard let rgb = shoes ? GarmentPixels.shoeBackdrop.rgb : GarmentPixels.backdrops.first(where: { $0.name == name })?.rgb,
            let image = cgImage(from: garment) else { throw CutoutError("Fotoğraf hazırlanamadı.") }
      let longest = CGFloat(max(image.width, image.height)) * 1.16
      let scale = 511.0 / longest
      let size = CGSize(width: min(511, (CGFloat(image.width) + longest * 0.138) * scale).rounded(.down),
                        height: min(511, (CGFloat(image.height) + longest * 0.138) * scale).rounded(.down))
      let format = UIGraphicsImageRendererFormat()
      format.scale = 1
      format.opaque = true
      format.preferredRange = .standard
      let jpeg = UIGraphicsImageRenderer(size: size, format: format).jpegData(withCompressionQuality: 0.92) { context in
        UIColor(red: CGFloat(rgb.0) / 255, green: CGFloat(rgb.1) / 255, blue: CGFloat(rgb.2) / 255, alpha: 1).setFill()
        context.fill(CGRect(origin: .zero, size: size))
        let w = CGFloat(image.width) * scale, h = CGFloat(image.height) * scale
        UIImage(cgImage: image).draw(in: CGRect(x: (size.width - w) / 2, y: (size.height - h) / 2, width: w, height: h))
      }
      return ["image": jpeg.base64EncodedString(), "backdrop": name]
    }

    // Cuts the pressed picture out of its backdrop, returns it to the garment's own colour and refuses it
    // when it would not pass for a product photo. `strays` says how far it is from the photographed garment: 0 is the same.
    AsyncFunction("finishPress") { (pressed: String, cutout: String, kind: String, hanger: String?, clips: Bool?) -> [String: Any] in
      guard #available(iOS 17.0, *), let view = GarmentPixels.Kind(rawValue: kind) else { throw CutoutError("Ütüleme iOS 17 veya üzerini gerektirir.") }
      var photo = try pixels(of: loadImage(cutout, longestSide: 768))
      photo.solidify()
      let picture = try loadImage(pressed, longestSide: 1024), whole = try pixels(of: picture)
      var result = whole
      // Sometimes the studio leaves out the backdrop or the hanger it was asked for. The garment itself is still right then.
      if view == .shoes || !result.removeBackdrop() {
        result = try cutGarment(picture, person: false, pair: view == .shoes, part: .all)
        result.fillInside(from: whole)
        if result.touchesEdge() { throw CutoutError("Stüdyo görseli yeterince iyi çıkmadı, bu yüzden kullanılmadı.") }
      }
      let want = photo.colour().mean, given = result.colour().mean
      let drift = result.lockColour(to: photo, hung: view == .hung)
      guard drift < GarmentPixels.maximumDrift,
            let product = try finished(result, view: view, hanger: hanger, clips: clips ?? false, pose: 0), let image = cgImage(from: product),
            let png = UIImage(cgImage: image).pngData() else {
        throw CutoutError("Stüdyo görseli yeterince iyi çıkmadı, bu yüzden kullanılmadı.")
      }
      // A dim photo makes white look grey, but a real colour that comes back much lighter or darker is another garment.
      let paler: Float = hypotf(want.y, want.z) > 0.03 ? max(0, abs(want.x - given.x) - 0.15) : 0
      let strays: Float = abs(photo.contrast() - product.contrast(hung: view == .hung)) + drift + paler
      return ["image": "data:image/png;base64," + png.base64EncodedString(), "strays": Double(strays)]
    }
  }
}

/// The photographed garment itself as a product picture, or nothing when the photo does not suit.
private func photographed(_ source: String, kind: String, hanger: String?, clips: Bool, pose: Int, iron: Bool) throws -> String {
  guard #available(iOS 17.0, *), let view = GarmentPixels.Kind(rawValue: kind) else { return "" }
  let photo = try loadImage(source, longestSide: 1024), whole = try pixels(of: photo)
  guard pose > 0 || whole.plainBackdrop(), !hasPerson(VNImageRequestHandler(cgImage: photo, options: [:])) else { return "" }
  var garment = try cutGarment(photo, person: false, pair: view == .shoes, part: .all)
  if whole.plainBackdrop() { garment.fillInside(from: whole); garment.removeRim(of: whole.ground()) }
  if pose > 0 || view == .hung, garment.trimmed()?.hook() == nil, garment.touchesEdge() { return "" }
  if iron { garment = garment.ironed() }
  guard let product = try finished(garment, view: view, hanger: hanger, clips: clips, pose: pose), product.width >= 200,
        let image = cgImage(from: product), let png = UIImage(cgImage: image).pngData() else { return "" }
  return "data:image/png;base64," + png.base64EncodedString()
}

/// The finished picture of a cut out garment. Clothes without a hanger are put on ours.
private func finished(_ garment: GarmentPixels, view: GarmentPixels.Kind, hanger: String?, clips: Bool, pose: Int) throws -> GarmentPixels? {
  var garment = garment
  if let hanger, view == .hung, garment.trimmed()?.hook() == nil {
    if pose > 0 { garment = garment.straightened() }
    guard let onHanger = garment.hung(on: try pixels(of: loadImage(hanger, longestSide: 512)), clips: clips, loose: pose > 1) else { return nil }
    garment = onHanger
  }
  return garment.productPicture(view, loose: pose > 1)
}

/// Reads a data URL or a local file, applies its rotation and limits its size.
private func loadImage(_ source: String, longestSide: CGFloat) throws -> CGImage {
  let bytes: Data
  if source.hasPrefix("data:image/"), let comma = source.firstIndex(of: ","),
     let decoded = Data(base64Encoded: String(source[source.index(after: comma)...])) {
    bytes = decoded
  } else if let url = URL(string: source), url.isFileURL {
    bytes = try Data(contentsOf: url)
  } else {
    throw CutoutError("Fotoğraf okunamadı.")
  }
  guard let image = UIImage(data: bytes), image.size.width > 0, image.size.height > 0 else {
    throw CutoutError("Geçersiz fotoğraf.")
  }
  let scale = min(1.0, longestSide / max(image.size.width, image.size.height))
  let size = CGSize(width: max(1, (image.size.width * scale).rounded()), height: max(1, (image.size.height * scale).rounded()))
  let format = UIGraphicsImageRendererFormat()
  format.scale = 1
  format.preferredRange = .standard
  let normalized = UIGraphicsImageRenderer(size: size, format: format).image { _ in
    image.draw(in: CGRect(origin: .zero, size: size))
  }
  guard let result = normalized.cgImage else { throw CutoutError("Fotoğraf hazırlanamadı.") }
  return result
}

private func hasPerson(_ handler: VNImageRequestHandler) -> Bool {
  let people = VNDetectHumanRectanglesRequest()
  people.upperBodyOnly = false
  try? handler.perform([people])
  return (people.results ?? []).contains { $0.confidence >= 0.5 }
}

/// The photo with everything but the garment made transparent.
@available(iOS 17.0, *)
private func cutGarment(_ image: CGImage, person: Bool, pair: Bool, part: GarmentMask.Part) throws -> GarmentPixels {
  if person { return try cutFromPerson(image, part: part) }
  let request = VNGenerateForegroundInstanceMaskRequest()
  let handler = VNImageRequestHandler(cgImage: image, options: [:])
  try handler.perform([request])
  guard let observation = request.results?.first, let instances = garmentInstances(observation, pair: pair) else {
    // Other things lie around the garment: keep only what the clothing network recognises.
    if let garment = try? cutClothes(image, area: CGRect(x: 0, y: 0, width: image.width, height: image.height), part: .all) { return garment }
    throw CutoutError("Ürün ayrılamadı. Kıyafetin tamamının göründüğü daha aydınlık bir fotoğraf dene.")
  }
  let buffer = try observation.generateMaskedImage(ofInstances: instances, from: handler, croppedToInstancesExtent: false)
  let output = CIImage(cvPixelBuffer: buffer)
  guard let rendered = CIContext().createCGImage(output, from: output.extent) else {
    throw CutoutError("Temizlenen fotoğraf oluşturulamadı.")
  }
  return try pixels(of: rendered)
}

/// The most visible person in the photo. All places are photo pixels counted from the top left.
private struct Figure {
  var box: CGRect
  /// The person with some room around them.
  var area: CGRect
  var joints: [VNHumanBodyPoseObservation.JointName: CGPoint]

  init?(_ image: CGImage) {
    let whole = CGRect(x: 0, y: 0, width: image.width, height: image.height)
    let people = VNDetectHumanRectanglesRequest()
    people.upperBodyOnly = false
    try? VNImageRequestHandler(cgImage: image, options: [:]).perform([people])
    guard let nearest = (people.results ?? []).filter({ $0.confidence >= 0.5 })
      .max(by: { $0.boundingBox.width * $0.boundingBox.height < $1.boundingBox.width * $1.boundingBox.height })?.boundingBox else { return nil }
    // Vision counts from the bottom, pictures from the top.
    box = CGRect(x: nearest.minX * whole.width, y: (1 - nearest.maxY) * whole.height, width: nearest.width * whole.width, height: nearest.height * whole.height)
    area = box.insetBy(dx: -box.width * 0.14, dy: -box.height * 0.06).intersection(whole).integral
    joints = [:]
    guard let crop = image.cropping(to: area) else { return nil }
    let pose = VNDetectHumanBodyPoseRequest()
    try? VNImageRequestHandler(cgImage: crop, options: [:]).perform([pose])
    for (name, point) in (try? pose.results?.first?.recognizedPoints(.all)) ?? [:] where point.confidence > 0.3 {
      joints[name] = CGPoint(x: area.minX + point.location.x * area.width, y: area.minY + (1 - point.location.y) * area.height)
    }
  }

  /// Both legs hang down and both feet are on the floor, so the ankles say where the shoes are.
  var standing: Bool {
    guard let leftHip = joints[.leftHip], let rightHip = joints[.rightHip], let leftKnee = joints[.leftKnee], let rightKnee = joints[.rightKnee],
          let left = joints[.leftAnkle], let right = joints[.rightAnkle] else { return false }
    let hip = (leftHip.y + rightHip.y) / 2, size = box.height
    return left.y > leftKnee.y + 0.1 * size && right.y > rightKnee.y + 0.1 * size
      && leftKnee.y > hip + 0.05 * size && rightKnee.y > hip + 0.05 * size && abs(left.y - right.y) < 0.12 * size
  }
}

/// Takes one garment off the most visible person. Parts hidden behind a hand or a phone stay missing.
private func cutFromPerson(_ image: CGImage, part: GarmentMask.Part) throws -> GarmentPixels {
  guard let figure = Figure(image), let garment = try? cutClothes(image, area: figure.area, part: part) else {
    throw CutoutError("Kıyafet kişiden ayrılamadı. Kıyafetin tamamının göründüğü, daha aydınlık bir fotoğraf dene.")
  }
  return garment
}

/// What the clothing network and Vision see inside `area`, one value per cell.
private struct Worn {
  var area: CGRect
  var clothes: [Float]
  var person: [Float]?
  var colours: [SIMD3<Float>]
  var hip: Float?

  init(_ image: CGImage, area: CGRect) throws {
    guard let crop = image.cropping(to: area) else { throw CutoutError("Kıyafet ayrılamadı.") }
    self.area = area
    let outlines = VNGeneratePersonSegmentationRequest()
    outlines.qualityLevel = .accurate
    outlines.outputPixelFormat = kCVPixelFormatType_OneComponent8
    let pose = VNDetectHumanBodyPoseRequest()
    let handler = VNImageRequestHandler(cgImage: crop, options: [:])
    try? handler.perform([outlines])
    try? handler.perform([pose])
    let hips = [VNHumanBodyPoseObservation.JointName.leftHip, .rightHip]
      .compactMap { try? pose.results?.first?.recognizedPoint($0) }.filter { $0.confidence > 0.3 }
    hip = hips.isEmpty ? nil : Float(1 - hips.map { $0.location.y }.reduce(0, +) / CGFloat(hips.count))
    person = outlines.results?.first.map { shares(of: $0.pixelBuffer, side: GarmentMask.side) }
    let grid = try cells(of: crop)
    colours = grid.colours
    clothes = try GarmentModels.worn(grid.input, side: GarmentMask.side, folder: modelFolder).clothes
  }

  /// With a part, a person is expected in the area.
  func cut(_ part: GarmentMask.Part, from image: CGImage) throws -> GarmentPixels {
    guard let outline = GarmentMask.outline(clothes: clothes, person: part == .all && hip == nil ? nil : person, colours: colours, hip: hip, part: part)
    else { throw CutoutError("Kıyafet ayrılamadı.") }
    return try cutOut(image, area: area, outline: outline)
  }
}

/// Keeps the clothing inside `area`, which counts from the top.
private func cutClothes(_ image: CGImage, area: CGRect, part: GarmentMask.Part) throws -> GarmentPixels {
  try Worn(image, area: area).cut(part, from: image)
}

/// The shoes on the feet of a standing person, or nothing when they are not clearly visible.
private func cutShoes(_ image: CGImage, figure: Figure) -> (garment: GarmentPixels, read: Seen)? {
  guard figure.standing, let left = figure.joints[.leftAnkle], let right = figure.joints[.rightAnkle] else { return nil }
  let whole = CGRect(x: 0, y: 0, width: image.width, height: image.height), size = figure.box.height
  var best: (score: Double, garment: GarmentPixels, read: Seen)?
  // The network needs to see some leg to know a shoe, but not so much that the shoe gets small. Try a few distances.
  for (margin, above) in [(0.13, 0.08), (0.15, 0.25), (0.2, 0.42)] as [(CGFloat, CGFloat)] {
    let minX = min(left.x, right.x) - margin * size, maxX = max(left.x, right.x) + margin * size
    let bottom = max(left.y, right.y) + 0.12 * size, top = min(left.y, right.y) - above * size
    let span = max(maxX - minX, bottom - top)
    let area = CGRect(x: (minX + maxX - span) / 2, y: bottom - span, width: span, height: span).intersection(whole).integral
    guard area.width >= 20, area.height >= 20, let crop = image.cropping(to: area), let grid = try? cells(of: crop),
          let seen = try? GarmentModels.worn(grid.input, side: GarmentMask.side, folder: modelFolder) else { continue }
    let cell = SIMD2(Float(area.width), Float(area.height)) / Float(GarmentMask.side)
    let ankles = [left, right].map { SIMD2(Float($0.x - area.minX), Float($0.y - area.minY)) }
    guard let shoes = GarmentMask.shoes(other: seen.other, ankles: ankles, cell: cell, reach: Float(0.12 * size)),
          shoes.certainty >= 0.7, shoes.length >= 40 else { continue }
    // Cut off by the edge of the photo.
    if (shoes.left && area.minX <= 0) || (shoes.right && area.maxX >= whole.maxX) || (shoes.bottom && area.maxY >= whole.maxY) { continue }
    guard let garment = try? cutOut(image, area: area, outline: shoes.outline), let box = garment.bounds,
          let read = try? readGarment(image, garment: garment, box: box) else { continue }
    var sure = 0.0
    for kind in read.kinds where GarmentModels.shoes.contains(kind["kind"] as? String ?? "") { sure += (kind["confidence"] as? Double) ?? 0 }
    let score = sure * Double(shoes.certainty)
    if sure >= 0.7 && score > (best?.score ?? 0) { best = (score, garment, read) }
  }
  return best.map { ($0.garment, $0.read) }
}

/// Every garment the person in the photo wears: a dress, or an upper and a lower garment, and shoes when they are clear.
private func readOutfit(_ image: CGImage) throws -> [[String: Any]] {
  guard let figure = Figure(image), let worn = try? Worn(image, area: figure.area) else { return [] }
  func piece(_ part: String, _ garment: GarmentPixels, _ read: Seen) -> [String: Any]? {
    guard let box = garment.bounds, let trimmed = garment.trimmed(margin: 0),
          let png = cgImage(from: part == "shoes" ? trimmed.closingGap() : trimmed).flatMap({ UIImage(cgImage: $0).pngData() }) else { return nil }
    return ["part": part, "image": "data:image/png;base64," + png.base64EncodedString(), "kinds": read.kinds, "traits": read.traits, "pixels": garment.samples(24, in: box)]
  }
  func cut(_ part: GarmentMask.Part) -> (garment: GarmentPixels, read: Seen)? {
    guard let garment = try? worn.cut(part, from: image), let box = garment.bounds,
          let read = try? readGarment(image, garment: garment, box: box) else { return nil }
    return (garment, read)
  }
  let shoes = cutShoes(image, figure: figure)
  var found = [[String: Any]?]()
  // The kinds come most likely first.
  if worn.hip != nil, let all = cut(.all), let first = all.read.kinds.first,
     first["kind"] as? String == "elbise", let share = first["confidence"] as? Double, share > 0.5 {
    found.append(piece("all", all.garment, all.read))
  } else {
    if let upper = cut(.upper) { found.append(piece("upper", upper.garment, upper.read)) }
    // Without a knee in the picture only a strip of the lower garment would be visible.
    if worn.hip != nil, figure.joints[.leftKnee] != nil || figure.joints[.rightKnee] != nil, var lower = cut(.lower) {
      if let shoes { lower.garment.removeShoes(shoes.garment) }
      found.append(piece("lower", lower.garment, lower.read))
    }
  }
  if let shoes { found.append(piece("shoes", shoes.garment, shoes.read)) }
  return found.compactMap { $0 }
}

/// A crop as the clothing network wants it, with the colour of every cell.
private func cells(of crop: CGImage) throws -> (input: [Float], colours: [SIMD3<Float>]) {
  let side = GarmentMask.side
  let small = try drawn(crop, width: side, height: side, in: CGRect(x: 0, y: 0, width: side, height: side))
  var input = [Float](), colours = [SIMD3<Float>]()
  input.reserveCapacity(side * side * 3); colours.reserveCapacity(side * side)
  for i in stride(from: 0, to: small.count, by: 4) {
    for k in 0..<3 { input.append(Float(small[i + k]) / 255) }
    colours.append(GarmentPixels.lab(small[i], small[i + 1], small[i + 2]))
  }
  return (input, colours)
}

/// Makes everything outside the outline transparent. The outline covers `area` of the photo.
private func cutOut(_ image: CGImage, area: CGRect, outline: [Float]) throws -> GarmentPixels {
  let side = GarmentMask.side
  // Enlarge the outline smoothly, then sharpen its rim.
  let gray = outline.map { UInt8(max(0, min(255, $0 * 255))) }
  guard let provider = CGDataProvider(data: Data(gray) as CFData),
        let mask = CGImage(width: side, height: side, bitsPerComponent: 8, bitsPerPixel: 8, bytesPerRow: side,
                           space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGBitmapInfo(rawValue: 0), provider: provider,
                           decode: nil, shouldInterpolate: true, intent: .defaultIntent) else { throw CutoutError("Kıyafet ayrılamadı.") }
  let edges = try drawn(mask, width: image.width, height: image.height, in: CGRect(x: area.minX, y: CGFloat(image.height) - area.maxY, width: area.width, height: area.height))
  var result = try pixels(of: image)
  for i in stride(from: 0, to: result.rgba.count, by: 4) {
    let share = max(0, min(1, (Float(edges[i]) / 255 - 0.4) / 0.3))
    result.rgba[i + 3] = UInt8(share * 255)
  }
  return result
}

/// What a garment is, most likely kind first, and what else the network sees in it: sleeves, pattern, material.
private typealias Seen = (kinds: [[String: Any]], traits: [String: Double])
/// Judged on the photo inside `box` and, when there is one, on the cutout.
private func readGarment(_ image: CGImage, garment: GarmentPixels?, box: CGRect) throws -> Seen {
  let whole = CGRect(x: 0, y: 0, width: image.width, height: image.height)
  let area = box.insetBy(dx: -whole.width * 0.04, dy: -whole.height * 0.04).intersection(whole).integral
  let sources: [CGImage?] = [image, garment.flatMap { cgImage(from: $0) }]
  let crops = sources.compactMap { $0?.cropping(to: area) }
  guard !crops.isEmpty else { return ([], [:]) }
  let side = 224, scale = CGFloat(side) / max(area.width, area.height)
  let size = CGSize(width: area.width * scale, height: area.height * scale)
  let frame = CGRect(x: (CGFloat(side) - size.width) / 2, y: (CGFloat(side) - size.height) / 2, width: size.width, height: size.height)
  var total = [Float](repeating: 0, count: GarmentModels.kinds.count), traits = [String: Double]()
  for crop in crops {
    let bytes = try drawn(crop, width: side, height: side, in: frame, paper: CGColor(srgbRed: 235 / 255, green: 232 / 255, blue: 226 / 255, alpha: 1))
    var input = [Float]()
    input.reserveCapacity(side * side * 3)
    for i in stride(from: 0, to: bytes.count, by: 4) { for k in 0..<3 { input.append(Float(bytes[i + k])) } }
    let read = GarmentModels.read(try GarmentModels.run(.kinds, input, side: side, folder: modelFolder))
    for i in 0..<min(total.count, read.kinds.count) { total[i] += read.kinds[i] / Float(crops.count) }
    for (name, share) in zip(GarmentModels.traits, read.traits) { traits[name, default: 0] += Double(share) / Double(crops.count) }
  }
  let kinds: [[String: Any]] = zip(GarmentModels.kinds, total).sorted { $0.1 > $1.1 }.map { ["kind": $0.0, "confidence": Double($0.1)] }
  return (kinds, traits)
}

private var modelFolder: Bundle { Bundle(for: KombiqoCutoutModule.self) }

/// Draws a picture into plain RGBA bytes. `frame` counts from the bottom, as Core Graphics does.
private func drawn(_ image: CGImage, width: Int, height: Int, in frame: CGRect, paper: CGColor? = nil) throws -> [UInt8] {
  var bytes = [UInt8](repeating: 0, count: width * height * 4)
  let done = bytes.withUnsafeMutableBytes { raw -> Bool in
    guard let space = CGColorSpace(name: CGColorSpace.sRGB),
          let context = CGContext(data: raw.baseAddress, width: width, height: height, bitsPerComponent: 8,
                                  bytesPerRow: width * 4, space: space, bitmapInfo: bitmapInfo) else { return false }
    context.interpolationQuality = .high
    if let paper { context.setFillColor(paper); context.fill(CGRect(x: 0, y: 0, width: width, height: height)) }
    context.draw(image, in: frame)
    return true
  }
  guard done else { throw CutoutError("Fotoğraf hazırlanamadı.") }
  return bytes
}

/// A one-channel Vision mask, read at the centre of each cell.
private func shares(of buffer: CVPixelBuffer, side: Int) -> [Float] {
  CVPixelBufferLockBaseAddress(buffer, .readOnly)
  defer { CVPixelBufferUnlockBaseAddress(buffer, .readOnly) }
  guard let base = CVPixelBufferGetBaseAddress(buffer)?.assumingMemoryBound(to: UInt8.self) else { return [] }
  let width = CVPixelBufferGetWidth(buffer), height = CVPixelBufferGetHeight(buffer), row = CVPixelBufferGetBytesPerRow(buffer)
  return (0..<side * side).map { i in
    let x = (2 * (i % side) + 1) * width / (2 * side), y = (2 * (i / side) + 1) * height / (2 * side)
    return Float(base[y * row + x]) / 255
  }
}

private extension GarmentPixels {
  /// The rectangle around everything visible.
  var bounds: CGRect? {
    var left = width, top = height, right = -1, bottom = -1
    for y in 0..<height { for x in 0..<width where rgba[(y * width + x) * 4 + 3] > 128 {
      left = min(left, x); right = max(right, x); top = min(top, y); bottom = max(bottom, y)
    } }
    return right > left && bottom > top ? CGRect(x: left, y: top, width: right - left + 1, height: bottom - top + 1) : nil
  }
  /// An even grid of colours, as RGBA numbers.
  func samples(_ count: Int, in area: CGRect) -> [Int] {
    var out = [Int]()
    for r in 0..<count { for c in 0..<count {
      let x = min(width - 1, Int(area.minX + (CGFloat(c) + 0.5) * area.width / CGFloat(count)))
      let y = min(height - 1, Int(area.minY + (CGFloat(r) + 0.5) * area.height / CGFloat(count)))
      for k in 0..<4 { out.append(Int(rgba[(y * width + x) * 4 + k])) }
    } }
    return out
  }
}

/// One garment, even when the room around it was detected as further objects.
/// A pair of shoes may be two objects of similar size.
@available(iOS 17.0, *)
private func garmentInstances(_ observation: VNInstanceMaskObservation, pair: Bool) -> IndexSet? {
  let all = observation.allInstances
  guard all.count > 1 else { return all.isEmpty ? nil : all }
  let mask = observation.instanceMask
  CVPixelBufferLockBaseAddress(mask, .readOnly)
  defer { CVPixelBufferUnlockBaseAddress(mask, .readOnly) }
  guard let base = CVPixelBufferGetBaseAddress(mask)?.assumingMemoryBound(to: UInt8.self) else { return nil }
  let width = CVPixelBufferGetWidth(mask), height = CVPixelBufferGetHeight(mask), row = CVPixelBufferGetBytesPerRow(mask)
  var sizes = [Int](repeating: 0, count: 256)
  for y in 0..<height { for x in 0..<width { sizes[Int(base[y * row + x])] += 1 } }
  let ranked = all.filter { $0 < 256 }.sorted { sizes[$0] > sizes[$1] }
  guard let first = ranked.first, sizes[first] > 0 else { return nil }
  if pair { return IndexSet(ranked.filter { sizes[$0] * 3 >= sizes[first] }.prefix(2)) }
  // Two garments of similar size: do not guess which one was meant.
  guard ranked.count < 2 || sizes[ranked[1]] * 2 < sizes[first] else { return nil }
  return IndexSet(integer: first)
}

private let bitmapInfo = CGImageAlphaInfo.premultipliedLast.rawValue | CGBitmapInfo.byteOrder32Big.rawValue

private func pixels(of image: CGImage) throws -> GarmentPixels {
  let width = image.width, height = image.height
  var bytes = [UInt8](repeating: 0, count: width * height * 4)
  let drawn = bytes.withUnsafeMutableBytes { raw -> Bool in
    guard let space = CGColorSpace(name: CGColorSpace.sRGB),
          let context = CGContext(data: raw.baseAddress, width: width, height: height, bitsPerComponent: 8,
                                  bytesPerRow: width * 4, space: space, bitmapInfo: bitmapInfo) else { return false }
    context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
    return true
  }
  guard drawn else { throw CutoutError("Fotoğraf hazırlanamadı.") }
  for i in stride(from: 0, to: bytes.count, by: 4) where bytes[i + 3] > 0 && bytes[i + 3] < 255 {
    let alpha = Int(bytes[i + 3])
    for k in 0..<3 { bytes[i + k] = UInt8(min(255, Int(bytes[i + k]) * 255 / alpha)) }
  }
  return GarmentPixels(rgba: bytes, width: width, height: height)
}

private func cgImage(from garment: GarmentPixels) -> CGImage? {
  var bytes = garment.rgba
  for i in stride(from: 0, to: bytes.count, by: 4) where bytes[i + 3] < 255 {
    let alpha = Int(bytes[i + 3])
    for k in 0..<3 { bytes[i + k] = UInt8(Int(bytes[i + k]) * alpha / 255) }
  }
  guard let space = CGColorSpace(name: CGColorSpace.sRGB), let provider = CGDataProvider(data: Data(bytes) as CFData) else { return nil }
  return CGImage(width: garment.width, height: garment.height, bitsPerComponent: 8, bitsPerPixel: 32,
                 bytesPerRow: garment.width * 4, space: space, bitmapInfo: CGBitmapInfo(rawValue: bitmapInfo),
                 provider: provider, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
}

private struct CutoutError: LocalizedError {
  let message: String
  init(_ message: String) { self.message = message }
  var errorDescription: String? { message }
}
