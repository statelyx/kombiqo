// Runs on the Mac that builds the app: do the shipped networks give the numbers they gave when they were made?
import Foundation

setvbuf(stdout, nil, _IONBF, 0) // Keep finished checks in the log when a later one stops the run.

let here = URL(fileURLWithPath: CommandLine.arguments[1])
let expected = try JSONDecoder().decode([String: [Float]].self, from: Data(contentsOf: here.appendingPathComponent("check/expected.json")))
guard let folder = Bundle(url: here.appendingPathComponent("ios/Models")) else { fatalError("Models folder not found") }

for (name, side, scale) in [(GarmentModels.Name.clothes, 256, Float(1)), (.kinds, 224, Float(255))] {
  let input = (0..<side * side * 3).map { Float($0 * 37 % 256) / 255 * scale }
  let result = try GarmentModels.run(name, input, side: side, folder: folder)
  let wanted = expected[name.rawValue]!
  let step = name == .clothes ? 997 : 1
  let count = (result.count + step - 1) / step
  print("\(name.rawValue): \(result.count) numbers, \(count) compared with \(wanted.count) expected")
  guard count == wanted.count else { fatalError("\(name.rawValue): expected.json was made for another version of this network") }
  if name == .kinds { guard GarmentModels.read(result).kinds.count == GarmentModels.kinds.count else { fatalError("The names in GarmentModels do not fit \(result.count) numbers") } }
  let worst = wanted.enumerated().map { abs(result[$0.offset * step] - $0.element) }.max()!
  print("\(name.rawValue): largest difference \(worst)")
  // Plain scores run to 7 here, shares only to 1.
  guard worst < (name == .kinds ? 0.4 : 0.08) else { fatalError("\(name.rawValue) does not match its expected output") }
}

// A figure in a green top and blue trousers in front of a wall, with a chair beside it.
let side = GarmentMask.side
var clothes = [Float](repeating: 0, count: side * side)
var colours = [SIMD3<Float>](repeating: GarmentPixels.lab(220, 220, 220), count: side * side)
for y in 60..<240 { for x in 90..<170 { clothes[y * side + x] = 0.95; colours[y * side + x] = y < 150 ? GarmentPixels.lab(40, 140, 60) : GarmentPixels.lab(40, 60, 160) } }
for y in 200..<212 { for x in 10..<22 { clothes[y * side + x] = 0.9 } }
func rows(_ part: GarmentMask.Part) -> ClosedRange<Int> {
  let outline = GarmentMask.outline(clothes: clothes, person: nil, colours: colours, hip: 0.55, part: part)!
  precondition(outline[205 * side + 15] == 0, "the chair was kept")
  let filled = (0..<side).filter { outline[$0 * side + 130] > 0.5 }
  return filled.first!...filled.last!
}
precondition(rows(.upper) == 60...149 && rows(.auto) == 60...149 && rows(.lower) == 150...239 && rows(.all) == 60...239, "wrong split")
print("outline: ok")

// Two shoes below the ankles, and a bag on the floor further away.
var other = [Float](repeating: 0, count: side * side)
for y in 200..<220 { for x in Array(60..<95) + Array(150..<185) { other[y * side + x] = 0.9 } }
for y in 180..<225 { for x in 215..<250 { other[y * side + x] = 0.95 } }
let ankles = [SIMD2<Float>(75, 195) * 2, SIMD2<Float>(165, 195) * 2]
let shoes = GarmentMask.shoes(other: other, ankles: ankles, cell: SIMD2(2, 2), reach: 80)!
precondition(shoes.outline[210 * side + 70] > 0.5 && shoes.outline[210 * side + 170] > 0.5 && shoes.outline[200 * side + 230] == 0, "wrong shoes")
precondition(abs(shoes.length - 70) < 0.1 && abs(shoes.certainty - 0.9) < 0.01 && !shoes.left && !shoes.right && !shoes.bottom, "wrong measures")
precondition(GarmentMask.shoes(other: other, ankles: [SIMD2(20, 20)], cell: SIMD2(2, 2), reach: 80) == nil, "shoes without a foot")
var pair = GarmentPixels(rgba: [UInt8](repeating: 0, count: 100 * 4), width: 100, height: 1)
pair.rgba[3] = 255; pair.rgba[99 * 4 + 3] = 255
let joined = pair.closingGap()
precondition(joined.width == 7 && joined.rgba[3] == 255 && joined.rgba[6 * 4 + 3] == 255, "the gap was kept")
var leg = GarmentPixels(rgba: [UInt8](repeating: 255, count: 10 * 4), width: 1, height: 10), foot = GarmentPixels(rgba: [UInt8](repeating: 0, count: 10 * 4), width: 1, height: 10)
foot.rgba[6 * 4 + 3] = 255
leg.removeShoes(foot)
precondition((0..<10).filter { leg.rgba[$0 * 4 + 3] > 0 } == [0, 1, 2, 3], "the shoe stayed on the leg")
print("shoes: ok")
