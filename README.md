# Tag holder: SOLUM EL026F6W4A research

**Generate a holder STL in the browser: https://jra3.github.io/tagholder/** (source in `docs/`).

Reference material for designing a holder around the SOLUM Newton PRO 2.6" electronic shelf label, model **EL026F6W4A**.

## How the design came together

The goal was a printed clip that hangs one of these e-paper tags on the rim of an Aqueon aquarium, so each tank gets its own live label. No holder like that exists, and nobody publishes a 3D model of this tag, so the design had to be built up from the datasheet, from how stores already mount these tags, and from a lot of 20 mm test prints.

**Starting from the datasheet.** SOLUM's Newton PRO datasheet has a dimensioned drawing of the 2.6" tag (Figure 6, page 14). The useful part is the back. The rear body is narrower than the face and has a lip along the top and bottom edges, 33.9 mm apart overall. Everything in this design hangs off those two numbers: the 33.9 mm lip height and the 1.7 mm lip depth. The drawing leaves out corner radii, the exact undercut and draft, so the fit had to be found by printing rather than by trusting the drawing.

**Looking at how stores mount them.** In a store these tags clip onto a shelf-edge rail by those rear lips. Commercial holders built for SoluM tags (the Hiplastics range, the e-shelf-labels.com mount catalog and Ovelar's Newton accessories) all grab the tag that way, and none of them publish CAD. Community models on Printables and elsewhere are for older or bigger SOLUM tags (GR26, 2.9") and don't fit this case. So the holder copies the shelf-rail idea: a short rail whose hooks snap over the tag's rear lips, the way the shelf rail does.

**Getting the snap right.** `tools/rail_stl.py` draws the rail's cross-section from a handful of parameters and extrudes it. Three rails were printed with hook tips 32.4, 32.9 and 33.4 mm apart. The tightest, 32.4, held best: 0.75 mm of interference per side against the 33.9 mm lips. It has been the default since.

**Hanging it on a tank.** Aqueon doesn't publish rim dimensions either. The first guess, an 11.4 mm gap, came from measuring two Printables parts sold as fitting Aqueon rims, plus forum reports of the trim width. One of those parts steps down about 7 mm on the inside, which looks like the lid ledge, so the inner leg stays at 6 mm to clear it. After that it was calipers and test segments, each with its gap engraved on top, printed three to five at a time per tank size until one fit. Some guesses were close (the 20 gal took 11.4 on the first try). Others weren't: the 10 gal rim turned out to be 8.2 mm, far from the 11.4 starting point.

**Stopping it from swinging off.** A hook alone lets the tag tip away from the glass. A small tab on the back of the rail fixes that by catching under the rim's bottom edge. Its depth had to be tuned per tank, often in 0.2 to 1 mm steps: 27 mm on the 10 gal was loose and 25 was snug; on the 20 gal, 31 wouldn't go on and 32 was loose, so 31.2 to 31.8 split the difference and 31.4 won. The 40 breeder broke the pattern. Its rim is 38.1 mm tall, and tabs set a little above that, as on the 10 gal, were all too high to catch. The winning tab sits at 38.2 mm, below the bottom of the rail, so the script grew an option to extend the back web downward to carry it.

**Finals.** The tested parts carried engraved numbers so they could be told apart. The finals have none, and they come straight from the script: 10 gal (gap 8.2, tab 25), 20 gal (11.4, tab 31.4), 40 breeder (13.6, tab 38.2), 55 gal (13.8) and 60 breeder (25.4). The 55 and 60 don't have tabs yet because their rim heights haven't been measured. The fit-test log below has every round.

**The web page.** To let anyone make one without Python or CAD, `docs/` ports the script's geometry to plain JavaScript. It draws the same cross-section as you type and builds the STL in the browser. `tools/check_web_port.mjs` runs the Python script for every preset and a set of edge cases, and confirms that the JavaScript produces the same outline and the same triangles.

## The tag

- SOLUM Newton PRO 2.6", BWRY (black/white/red/yellow e-paper), white housing
- Model code breakdown (datasheet p.27): `W` = white housing (`B` = black), `4` = BWRY display, `A` = button + NFC + LED
- FCC ID: 2AFWN-EL026F6W4A (filed 2023-12-14)
- Display: 360 × 184 px, 152 dpi
- Power: 2 × CR2450
- Radio: 2.4 GHz proprietary + NFC (FeliCa, NFC Forum Type 3, 13.56 MHz)
- Weight: 38.40 g per the datasheet, 35.0 g per the FCC user guide

## Mechanical dimensions (mm)

From datasheet Figure 6, page 14. See `reference/EL026F6W4A_mechanical_drawing_p14.png`.

| Feature | mm | in |
|---|---|---|
| Overall width | 79.2 | 3.12 |
| Overall height | 42.5 | 1.67 |
| Overall depth | 10.45 | 0.41 |
| Display viewing area | 60.0 × 30.7 | 2.36 × 1.21 |
| Front bezel/face depth | 5.8 | 0.23 |
| Rear body height, overall | 33.9 | 1.33 |
| Rear body height, between rail lips | 31.3 | 1.23 |
| Top rail lip | 2.3 | 0.09 |
| Bottom rail lip | 1.7 | 0.07 |
| Top clip/notch zone on back, width | 33.3 | 1.31 |
| Notch offset from left edge of that zone | 15.0 | 0.59 |
| Bottom tab width | 29.4 | 1.16 |

The rear body is narrower than the front face. The front plate overhangs it top and bottom, and the rear has rail lips, which is how it clips onto shelf rails. That rear profile is what a holder has to grab.

### Not in the drawing (measure with calipers)

- Corner radii, front and rear
- Exact rail lip profile and undercut depth
- Display window position (offset from the edges); the drawing gives only its size
- Locations of the LED, button, side MAC label and battery cover
- Draft angles and chamfers

## 3D models

No STEP/STL of the EL026F6W4A turned up anywhere: GrabCAD, Printables, Thingiverse or SOLUM. Options:

1. Ask SOLUM or a distributor for CAD. They sometimes provide it for fixture/holder design, possibly under NDA.
2. Model it in Fusion from the table above plus caliper measurements.

Related community models, none of which fit this tag as-is:

- [Solum GR26 ESL clip-in mount](https://api.thinger.rocks/3dmodel/112593-solum-gr26-esl-clip-in-mount): 2.6" spring clip-in mount, but for the older GR26 tag, which has a different case
- [Solum 2.9" ST-GR29000 lanyard mount](https://www.printables.com/model/1544364-solum-29-st-gr29000-esl-lanyard-mount-for-name-tag)
- [Solum ST-GR29000 wall mount holder](https://www.printables.com/model/1098025-solum-st-gr29000-esl-wall-mount-holder)
- [Flash adapter for ST-GR2900N/GR29000](https://www.printables.com/model/1112562-flash-adapter-for-solum-st-gr2900n-gr29000-epaper)
- [Solum E Ink display stand](https://www.printables.com/model/660926-solum-e-ink-display-stand/related) (holds up to six 2.9" tags)

Commercial holders, no CAD available: [Hiplastics SoluM holders](https://en.hiplastics.com/solutions-for-solum-labels.html), the [e-shelf-labels.com mount catalog](https://www.e-shelf-labels.com/files/dateien/pdf/Werbemittel_1/2023_07%20ESL-Halterungskatalog_web_engl.pdf) and the [Ovelar Newton accessories catalog](https://ovelar-retail.com/wp-content/uploads/2024/09/ACCESSORIES-CATALOG-2024_online.pdf).

## Rail fit test

`tools/rail_stl.py` generates a 20 mm test segment of a rail that snaps onto the tag's rear lips. Three hook tip gaps were printed: 32.4, 32.9 and 33.4 mm. **32.4 mm fit best.** That's the tightest one, with 0.75 mm of snap interference per side against the 33.9 mm lip height, and it's the script default. The other parameters were left at their defaults (0.25 mm clearance, 1.8 mm hook lip, 0.6 mm lead-in).

`--rim-gap` adds an inverted-U hook above the rail so it hangs on an aquarium rim, with the tag facing out. The gap is measured from the rail back to the inner leg and should be the rim thickness plus clearance. Aqueon doesn't publish rim dimensions, so measure them. `--hook-t`, `--hook-rise` and `--hook-leg` set the hook's thickness, how far it sits above the rail, and how deep the inner leg drops.

```sh
python3 tools/rail_stl.py --rim-gap <mm> -o print/rail_hook.stl
```

Rim estimate: two Printables parts sold as fitting snugly on Aqueon rims, [Chihiros Series B mount](https://www.printables.com/model/1521967) and [Chihiros WRGB II leg holder](https://www.printables.com/model/1087703), both have an 11.4 mm rim slot. The WRGB II part also steps down about 7 mm on one side, which looks like the lid ledge, so the inner leg is kept to 6 mm. The tank sizes they were made for aren't stated. Forum reports agree: the black trim on Aqueon tanks of 40 gal and under is about 3/4" (19 mm) at its widest, which matches the WRGB II part (11.45 cap + 6.7 ledge = 18.1). Aqueon 60 and 75 trim is 1-1/4" to 1-3/8", and the 55's isn't known. `print/rim_test_gap{11.4,11.9,12.4,13.4,14.4}.stl` are 20 mm test segments (`--rim-gap <g> --hook-leg 6`). Each has its gap engraved 0.5 mm deep in bold 5.5 mm text on top of the hook bridge. They were built in Fusion from `rail_stl.py --json` profiles (unsaved doc "Newton PRO rim hook tests (labeled)"); the 13.4 and 14.4 are for the 40B and 55 in case their caps are wider. The 55's center-brace clip ([Printables 1801180](https://www.printables.com/model/1801180)) is 14.5. Our 60 breeder's rim measured 25.1 mm front to back with calipers; `rim_test_gap{25.4,25.8,26.2}.stl` are for it.

The 10 gal rim calipers at 8.2 mm across the top; 8.4 was a little loose. `rim_test_gap{8.1,8.2,8.3}_tab27.stl` retest it and add a catch tab: `--tab-down 27 --tab-out 3` puts a 2.4 mm thick tab on the rail back, its top face 27 mm below the bridge underside (the 10 gal rim's height, top to lowest edge), sticking 3 mm toward the tank so it hooks under the rim's bottom edge and the holder can't swing out. The tab's bottom outer corner has a 1.2 mm 45° lead-in so it snaps past the rim edge. The 27 mm tab fit but was a little loose, so `rim_test_gap8.2_tab{26,25,24}.stl` raise it 1, 2 and 3 mm (labels T26/T25/T24). `rim_test_gap11.4_tab{31,32,33}.stl` add the tab to the 20 gal hook, 20 gal rim height estimated at about 32 mm (labels T31/T32/T33). **10 gal final: gap 8.2, tab 25** (snug grab on the rim); `holder_10g_gap8.2_tab25.stl` is the unlabeled production part, straight from `rail_stl.py --rim-gap 8.2 --hook-leg 6 --tab-down 25 --tab-out 3`. On the 20 gal, T32 was slightly loose and T31 wouldn't go on, so `rim_test_gap11.4_tab{31.2,31.4,31.6,31.8}.stl` split the difference (labels T31.2 etc., 3.8 mm text to fit the bridge). **20 gal final: gap 11.4, tab 31.4**; `holder_20g_gap11.4_tab31.4.stl` is unlabeled like the 10 gal one. The 40 breeder rim calipers at 38.1 mm tall, top edge to bottom edge. Tabs at 35.6–37.1 were all too high to catch, so `rim_test_gap13.6_tab{38.2,38.6,39.0,39.4}.stl` go at or below the rim height (labels T38.2 etc., 4.4 mm bold text engraved 0.5 mm; built in the Fusion doc from `rail_stl.py --json` profiles). At these depths the tab falls below the rail bottom, so `rail_stl.py` extends the 2 mm back web downward to carry it; parts get 0.4 mm taller per 0.4 mm of tab past 38.2. **40 breeder final: gap 13.6, tab 38.2** (the tightest test was the right fit); `holder_40b_gap13.6_tab38.2.stl` is unlabeled, straight from `rail_stl.py --rim-gap 13.6 --hook-leg 6 --tab-down 38.2 --tab-out 3`. It supersedes the tabless `holder_40b_gap13.6_blank.stl`.

## Other notes

- OpenDisplay lists the EL026F6W4A as compatible with its custom BLE firmware (M3 nRF52811 group): [Reusing Solum M3 displays](https://opendisplay.org/firmware/reusing_solum_displays.html). Flashing needs access to the board's debug pads, and a holder design could leave room for that.
- The datasheet's dimensions differ from other Newton variants (original Newton, Newton Core, Newton Lite), so check that any drawing you find is for **Newton PRO**.
- The datasheet is marked "Proprietary and Confidential" but is publicly posted by a distributor. Keep it out of any public repo.

## Files

```
reference/
  SOLUM_Newton_PRO_Datasheet_Rev1.0.pdf     full 53-page datasheet (all sizes)
  SOLUM_Newton_PRO_Datasheet_text.txt       extracted text, for grepping
  EL026F6W4A_mechanical_drawing_p14.png     2.6" mechanical drawing (Fig. 6)
  Newton_PRO_specs_p8.png                   spec table, all sizes (p.8)
tools/
  pdf.swift                                 PDFKit helper: text extraction / page render
  rail_stl.py                               parametric rail test segment -> STL
  check_web_port.mjs                        checks docs/geometry.js against rail_stl.py (node tools/check_web_port.mjs)
docs/                                       static STL generator page, served by GitHub Pages
  index.html, app.js, style.css             page: presets, live SVG cross-section, binary STL download
  geometry.js                               JS port of rail_stl.py's profile, triangulator and STL writer
  presets.json                              final per-tank fits (10g, 20g, 40B, 55, 60B)
print/ -> ~/MakerFiles/tagholder              symlink into the "MakerFiles" Syncthing share; write all outputs here
  rail_test_gap{32.4,32.9,33.4}.stl         fit test prints (32.4 chosen)
  rim_test_gap{11.4..14.4,25.4..26.2}.stl  rim hook test prints, gap engraved on top
  rim_test_gap{8.1,8.2,8.3}_tab27.stl      10 gal retest with the under-rim catch tab
  rim_test_gap8.2_tab{26,25,24}.stl        10 gal, tab raised 1-3 mm for a tighter catch
  rim_test_gap11.4_tab{31,32,33}.stl       20 gal with catch tab, 31-33 mm rim height
  rim_test_gap11.4_tab{31.2..31.8}.stl     20 gal tab, 0.2 mm steps between T31 (too tight) and T32 (loose)
  rim_test_gap13.6_tab{38.2..39.4}.stl     40B tab test, rim height 38.1, labeled T38.2..T39.4
  holder_10g_gap8.2_tab25.stl              10 gal final holder, no label
  holder_40b_gap13.6_tab38.2.stl           40 breeder final holder with catch tab, no label
  holder_20g_gap11.4_tab31.4.stl           20 gal final holder with catch tab, no label
  holder_{40b_gap13.6,60b_gap25.4}_blank.stl  40B/60B final holders without the engraved label (no catch tab yet)
  holder_55g_gap13.8_blank.stl             55 gal final holder, no label (no catch tab yet)
```

Usage of the helper:

```sh
swift tools/pdf.swift <file.pdf> text > out.txt
swift tools/pdf.swift <file.pdf> render <page#> out.png
```

## Sources

- [SOLUM Newton PRO datasheet (etiquetasdigitais.pt)](https://www.etiquetasdigitais.pt/wp-content/uploads/2024/07/Newton-PRO_Data-sheet_C-Lab_G_240320.pdf)
- [FCC ID 2AFWN-EL026F6W4A](https://fccid.io/2AFWN-EL026F6W4A)
- [EL026F6W4A specs/manuals (device.report)](https://device.report/solum/el026f6w4a)
- [EL026F6W4A user guide (manuals.plus)](https://manuals.plus/solum/el026f6w4a-newton-electronic-shelf-labels-manual)
- [SOLUM ESL 2021 presentation](https://www.4lean.net/catalogos/vol14/fornecedores/SOLUM.pdf)
- [OpenDisplay: Reusing Solum M3 displays](https://opendisplay.org/firmware/reusing_solum_displays.html)
