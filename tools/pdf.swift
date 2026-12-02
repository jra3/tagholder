import PDFKit
import AppKit
let args = CommandLine.arguments
let doc = PDFDocument(url: URL(fileURLWithPath: args[1]))!
if args[2] == "text" {
  for i in 0..<doc.pageCount { print("=== PAGE \(i+1)"); print(doc.page(at: i)?.string ?? "") }
} else {
  let i = Int(args[3])! - 1
  let page = doc.page(at: i)!
  let b = page.bounds(for: .mediaBox)
  let s: CGFloat = 2.5
  let img = NSImage(size: NSSize(width: b.width*s, height: b.height*s))
  img.lockFocus()
  NSColor.white.set(); NSRect(x:0,y:0,width:b.width*s,height:b.height*s).fill()
  let ctx = NSGraphicsContext.current!.cgContext
  ctx.scaleBy(x: s, y: s)
  page.draw(with: .mediaBox, to: ctx)
  img.unlockFocus()
  let rep = NSBitmapImageRep(data: img.tiffRepresentation!)!
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: args[4]))
}
