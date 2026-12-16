# CircuitBuilder

Offline electronics layout planner · desktop alpha · multi-board update

## Run locally

Install Node.js 22 or 24 and Git. The first installation downloads dependencies. The app runs locally after installation.

```sh
git clone https://github.com/T-rx/CircuitBuilder.git
cd CircuitBuilder
npm ci
npm test
npm start
```

Run `npm run build` to produce the standalone offline preview CircuitBench.html. Open it in a current WebGL2 browser. Use the Desktop workflow under Actions → Run workflow for unsigned macOS, Windows and Linux packages. Extract the archive before launching. Platform signing and notarization are pending.

## Try the prototype

1. Start with the four-part ESP32 layout or choose New. Click a component in the library to add it. Drag its body or enter X, Y, Z in millimetres and A in degrees about Z. The origin is the centre of the board. Use Fit after adding large parts.
2. Orbit by dragging the background. Right drag pans. Scroll zooms. Use Controls for shortcuts. Top is useful for placing pins. Use Bottom to inspect solder joints.
3. Choose Wire and select two board holes or terminals. Use Inspector buttons for obscured terminals. The prototype joins each column on each side of the centre gap. Each rail splits between X −2.54 and 0. Pins at Z zero within 0.16 mm of a hole connect automatically. Use Z above 0.1 mm for a floating module. Connections shows the active layout as net rows.
4. Select Perfboard, Stripboard or Direct. The planner packs rows and generates a chain of wires for each net. Drag parts to refine the suggestion. Moving on stripboard can change continuity. Review the connection differences, underside and cut list.
5. Prototype changes that alter nets flag existing assemblies. Update regenerates wires, keeping positions of existing parts. Suggest layout again replaces placement too. Check strip cuts again after moving or syncing because cuts originate from the suggested placement. Undo reverses edits. Changes in an assembly stay local.
6. Enter unit prices in CAD and target dimensions. View → zones shows approximate access volumes. The guide lists positions, approximate wire lengths and costs.
7. Save copy writes a JSON revision. Open restores it. Autosave holds one project in local storage with a size limit. Save copies especially when importing meshes. Only open trusted project files.
8. Define a part accepts a bounding box, clearance height and unique pin names with local X Y offsets. Optional STL, OBJ or self-contained GLB geometry is scaled to that box, Z up. Custom definitions travel with the project.

## Accuracy and scope

The 45 library entries include simplified placeholders. Model names identify intended parts. Verify dimensions, pin order, pin count and electrical ratings against the exact hardware. The example demonstrates editing and is electrically incomplete. The breadboard is an idealized 31-column model with split rails. The assembly boards use a fixed 2.54 mm grid. Some suggested placements can extend off board.

Checks are advisory. They cover selected supply conflicts, polarity patterns, open supply pins, shared holes, bounding boxes, nearby joints and a straight underside approach. They cannot certify continuity, solderability, voltage compatibility or safety. Wire curves can pass through parts. Envelope estimates exclude leads, wiring and tool space. Inspect the physical design independently before fabrication.

Pending work includes verified manufacturer footprints, STEP import, full electrical rules, conventional schematic symbols, individual lead shaping, optimized placement and routing, mechanical travel, saved revision browsing and printable enclosure generation.

## Code

- engine.js contains the component catalog, connectivity and placement logic.
- scene.js handles Three.js rendering, picking and mesh loading.
- app.js and ui.html implement project state, tools and panels.
- main.cjs launches Electron. build.js bundles local code with esbuild.
- engine.test.js covers breadboard topology, rail splits, assembly conversion and a supply short.


## Multiple boards and wiring

Use + Breadboard to extend the prototype. Extra boards are positioned automatically. Place here moves the selected part onto that board. Removing a board removes its slot wires and leaves parts in place. Undo restores it. Board B1 keeps the original slot addresses. Other boards use addresses such as @B2:7,2. Identical columns on different boards are isolated until wired.

Search within categories or expand library sections. Duplicate (Ctrl/Cmd+D) makes an unwired copy. Use either rotation button or enter degrees in A. Physical contact with a breadboard can still connect a duplicate.

In Wire mode pick two terminals or holes. Gold targets indicate default male pins, blue targets indicate sockets. The inspector and assembly guide list the required mating wire ends. Assumptions are female sockets on the Mega and breadboard, male headers or leads on other stock components. For a different header configuration use Define a part with an optional fourth column in each row, e.g. GND 0 0 female. Supported values are male, female and pad. Pads require soldering. These are model-based estimates. A gender match alone does not establish mechanical fit or accessibility.

The generic 7-segment package uses ten leads with internally linked COM and COM2. Check the manufacturer drawing for your specific part. Opening older projects updates built-in display and transistor pin positions. Review the resulting connections before saving a new copy.
