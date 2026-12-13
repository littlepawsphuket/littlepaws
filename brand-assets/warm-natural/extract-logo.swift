// Deterministic colour/alpha extraction of the supplied original. No glyphs redrawn.
import AppKit
let source=CommandLine.arguments[1], destination=CommandLine.arguments[2]
let input=NSBitmapImageRep(data:try Data(contentsOf:URL(fileURLWithPath:source)))!
let w=input.pixelsWide,h=input.pixelsHigh
let output=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:w,pixelsHigh:h,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:w*4,bitsPerPixel:32)!
var opaque=0,clear=0
for y in 0..<h {
 var blues=[Double]()
 for x in stride(from:0,to:w,by:4){let c=input.colorAt(x:x,y:y)!.usingColorSpace(.deviceRGB)!;blues.append(c.blueComponent)}
 blues.sort();let background=blues[Int(Double(blues.count)*0.85)]
 for x in 0..<w {
  let c=input.colorAt(x:x,y:y)!.usingColorSpace(.deviceRGB)!
  let coverage=max(0,min(1,(background-c.blueComponent)/(background-0.035)))
  let alpha=max(0,min(1,(coverage-0.04)/0.96))
  let gold=y>=285 && y<=400
  let rgb: [CGFloat]=gold ? [0.772549,0.545098,0.282353] : [0.290196,0.160784,0.082353]
  output.setColor(NSColor(deviceRed:rgb[0],green:rgb[1],blue:rgb[2],alpha:alpha),atX:x,y:y)
  if alpha==0 {clear+=1};if alpha>=0.95 {opaque+=1}
 }
}
// Drop isolated JPEG background speckles, never whole lettering or symbols.
var seen=Set<Int>()
for y in 0..<h {for x in 0..<w {
 let start=y*w+x
 if seen.contains(start) || output.colorAt(x:x,y:y)!.alphaComponent<=0 {continue}
 var queue=[start],cursor=0;seen.insert(start)
 while cursor<queue.count {let i=queue[cursor];cursor+=1;let px=i%w,py=i/w
  for (nx,ny) in [(px-1,py),(px+1,py),(px,py-1),(px,py+1)] {
   if nx<0 || nx>=w || ny<0 || ny>=h {continue};let n=ny*w+nx
   if !seen.contains(n) && output.colorAt(x:nx,y:ny)!.alphaComponent>0 {seen.insert(n);queue.append(n)}
  }
 }
 if queue.count<12 {for i in queue {output.setColor(NSColor(deviceRed:0,green:0,blue:0,alpha:0),atX:i%w,y:i/w)}}
}}
try output.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:destination))
print("Original geometry \(w)x\(h): \(clear) transparent pixels, \(opaque) opaque ink pixels")
