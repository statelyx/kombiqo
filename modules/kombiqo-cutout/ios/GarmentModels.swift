import CoreML
import Foundation

/// The two small networks shipped with the app. Both run on the phone; no picture leaves it.
/// `clothes`: which cells of a 256 x 256 photo are clothing, and which are other things worn, such as shoes. `kinds`: what sort of garment a 224 x 224 crop shows.
enum GarmentModels {
  enum Name: String { case clothes, kinds }
  static let kinds = ["blazer", "bluz", "bot", "canta", "ceket", "elbise", "esofman", "etek", "gomlek", "gozluk", "hirka", "jean", "kemer", "klasik", "mont", "palto", "pantolon", "polo", "sal", "sandalet", "sapka", "sirtcanta", "sneaker", "sort", "sweat", "tayt", "tisort", "topuklu", "triko"]

  static let shoes: Set<String> = ["bot", "klasik", "sandalet", "sneaker", "topuklu"]

  private static var loaded = [Name: MLModel]()
  private static let lock = NSLock()

  /// `image` is RGB, row by row: 0...1 for `clothes`, 0...255 for `kinds`.
  static func run(_ name: Name, _ image: [Float], side: Int, folder: Bundle) throws -> [Float] {
    let input = try MLMultiArray(shape: [1, side as NSNumber, side as NSNumber, 3], dataType: .float32)
    guard input.count == image.count else { throw CocoaError(.coderInvalidValue) }
    let pointer = input.dataPointer.bindMemory(to: Float.self, capacity: image.count)
    for i in 0..<image.count { pointer[i] = image[i] }
    let output = try model(name, folder: folder).prediction(from: MLDictionaryFeatureProvider(dictionary: ["image": input]))
    guard let result = output.featureValue(for: "result")?.multiArrayValue else { throw CocoaError(.coderValueNotFound) }
    return (0..<result.count).map { result[$0].floatValue }
  }

  /// How likely each cell is clothing, and how likely something else that is worn: shoes, a bag.
  static func worn(_ image: [Float], side: Int, folder: Bundle) throws -> (clothes: [Float], other: [Float]) {
    let both = try run(.clothes, image, side: side, folder: folder)
    guard both.count == side * side * 2 else { throw CocoaError(.coderInvalidValue) }
    return (stride(from: 0, to: both.count, by: 2).map { both[$0] }, stride(from: 1, to: both.count, by: 2).map { both[$0] })
  }

  private static func model(_ name: Name, folder: Bundle) throws -> MLModel {
    lock.lock(); defer { lock.unlock() }
    if let known = loaded[name] { return known }
    // Shipped under a neutral extension so that Xcode copies the file as it is; it is compiled here once per launch.
    guard let source = folder.url(forResource: name.rawValue, withExtension: "garmentmodel") else { throw CocoaError(.fileNoSuchFile) }
    let copy = FileManager.default.temporaryDirectory.appendingPathComponent("\(name.rawValue)-\(UUID().uuidString).mlmodel")
    try FileManager.default.copyItem(at: source, to: copy)
    defer { try? FileManager.default.removeItem(at: copy) }
    let compiled = try MLModel.compileModel(at: copy)
    let model = try MLModel(contentsOf: compiled)
    loaded[name] = model
    return model
  }
}
