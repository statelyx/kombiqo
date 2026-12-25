import ExpoModulesCore
import Vision
import CoreImage
import UIKit

public class KombiqoCutoutModule: Module {
  public func definition() -> ModuleDefinition {
    Name("KombiqoCutout")

    // No network or downloaded model: Vision's built-in classifier and text recognition.
    AsyncFunction("analyzeImage") { (source: String) -> [String: Any] in
      let bytes: Data
      if source.hasPrefix("data:image/"), let comma = source.firstIndex(of: ","),
         let decoded = Data(base64Encoded: String(source[source.index(after: comma)...])) {
        bytes = decoded
      } else if let url = URL(string: source), url.isFileURL {
        bytes = try Data(contentsOf: url)
      } else { throw CutoutError("Fotoğraf okunamadı.") }
      guard let image = UIImage(data: bytes), image.size.width > 0, image.size.height > 0 else {
        throw CutoutError("Geçersiz fotoğraf.")
      }
      let scale = min(1.0, 1024.0 / max(image.size.width, image.size.height))
      let size = CGSize(width: image.size.width * scale, height: image.size.height * scale)
      let format = UIGraphicsImageRendererFormat(); format.scale = 1
      let normalized = UIGraphicsImageRenderer(size: size, format: format).image { _ in
        image.draw(in: CGRect(origin: .zero, size: size))
      }
      guard let cg = normalized.cgImage else { throw CutoutError("Fotoğraf hazırlanamadı.") }
      let handler = VNImageRequestHandler(cgImage: cg, options: [:])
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
      // Sample only the central clothing area. This is a color suggestion, not segmentation.
      let rect = CGRect(x: Double(cg.width) * 0.3, y: Double(cg.height) * 0.25,
                        width: Double(cg.width) * 0.4, height: Double(cg.height) * 0.5)
      var pixels = [UInt8](repeating: 0, count: 24 * 24 * 4)
      if let crop = cg.cropping(to: rect) {
        pixels.withUnsafeMutableBytes { raw in
          if let context = CGContext(data: raw.baseAddress, width: 24, height: 24, bitsPerComponent: 8,
                                     bytesPerRow: 96, space: CGColorSpaceCreateDeviceRGB(),
                                     bitmapInfo: CGBitmapInfo.byteOrder32Big.rawValue | CGImageAlphaInfo.premultipliedLast.rawValue) {
            context.draw(crop, in: CGRect(x: 0, y: 0, width: 24, height: 24))
          }
        }
      }
      return ["labels": labels, "text": Array(text.prefix(30)), "pixels": pixels.map { Int($0) }]
    }

    Function("isSupported") { () -> Bool in
      if #available(iOS 17.0, *) { return true }
      return false
    }

    // Expo runs synchronous AsyncFunction bodies on a background queue.
    AsyncFunction("removeBackground") { (source: String, pair: Bool) -> String in
      guard #available(iOS 17.0, *) else {
        throw CutoutError("Arka plan temizleme için iOS 17 veya üzeri gerekir.")
      }
      // Normalize orientation and bound memory use before inference.
      let cgImage = try loadImage(source, longestSide: 1536)
      let request = VNGenerateForegroundInstanceMaskRequest()
      let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
      // A foreground mask also includes a person wearing the garment. Do not present
      // that as a clean product or invent the hidden parts of the clothing.
      let people = VNDetectHumanRectanglesRequest()
      people.upperBodyOnly = false
      try handler.perform([people])
      if (people.results ?? []).contains(where: { $0.confidence >= 0.5 }) {
        throw CutoutError("Fotoğrafta kişi görünüyor. Yalnızca ürünü ayırmak için kıyafetin tek başına, düz zemindeki fotoğrafını seç. Orijinal fotoğrafın korundu.")
      }
      try handler.perform([request])
      guard let observation = request.results?.first,
            let instances = garmentInstances(observation, pair: pair) else {
        throw CutoutError("Ürün ayrılamadı. Kıyafetin tamamının göründüğü daha aydınlık bir fotoğraf dene.")
      }
      let buffer = try observation.generateMaskedImage(
        ofInstances: instances, from: handler, croppedToInstancesExtent: true)
      let output = CIImage(cvPixelBuffer: buffer)
      guard let rendered = CIContext().createCGImage(output, from: output.extent),
            let png = UIImage(cgImage: rendered).pngData() else {
        throw CutoutError("Temizlenen fotoğraf oluşturulamadı.")
      }
      return "data:image/png;base64," + png.base64EncodedString()
    }

    // Small JPEG of the cleaned garment on a flat backdrop. Nothing of the room leaves the phone.
    AsyncFunction("prepareForPress") { (cutout: String) -> [String: String] in
      var garment = try pixels(of: loadImage(cutout, longestSide: 1024))
      garment.solidify()
      let name = garment.safestBackdrop()
      guard let rgb = GarmentPixels.backdrops.first(where: { $0.name == name })?.rgb,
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

    // Cuts the pressed picture out of its backdrop and returns it to the garment's own colour.
    AsyncFunction("finishPress") { (pressed: String, cutout: String) -> String in
      var photo = try pixels(of: loadImage(cutout, longestSide: 768))
      photo.solidify()
      var result = try pixels(of: loadImage(pressed, longestSide: 1024))
      guard result.removeBackdrop(), result.lockColour(to: photo) < GarmentPixels.maximumDrift,
            let trimmed = result.trimmed(), let image = cgImage(from: trimmed),
            let png = UIImage(cgImage: image).pngData() else {
        throw CutoutError("Ütülenmiş görsel kıyafetine yeterince benzemedi. Temizlenmiş fotoğrafın duruyor.")
      }
      return "data:image/png;base64," + png.base64EncodedString()
    }
  }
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
