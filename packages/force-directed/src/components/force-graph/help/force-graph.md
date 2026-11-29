## Look around

- **Orbit:** drag.
- **Pan:** right-drag.
- **Zoom:** scroll.

## Nodes

- **Fly to a node:** click it. The camera turns to it and closes in, keeping the side it looks from.
- **See where it is:** open **Node** in the top-left corner. It shows the last clicked node's id and coordinates.
- **Move a node:** double-click it, then drag the arrows. The **Node** panel follows its coordinates as it moves.
- **Label a node:** after double-clicking it, type in the **Node** panel's label (up to 50 characters). Labels show
  beside nodes once they are close enough to read.
- **Stop editing:** press `Escape`.

## Find a node

Type in **Search labels**, beside **Node**. Labelled nodes are listed in alphabetical order; pick one to fly to it, as
if you had clicked it. The node being shown is checked in the list.

## Graphs

Open the settings (the cog):

- **Graph** switches between generated graphs. **Label** renames the one shown, **Geometry** draws its nodes as
  spheres, boxes or tetrahedrons, and **Delete graph** removes it, after asking.
- **Camera** switches between perspective and orthographic, and sets the field of view.
- **Generate** builds a graph from a node count and link distance. Each pair is stored separately, so asking for one
  you already have opens it instead.
- **Download** saves the graph shown as JSON; **Load file** brings one back.
- **Pin** keeps the settings, or the **Node** panel, open while you work.

## Keyboard

| Key      | Does                                 |
| -------- | ------------------------------------ |
| `Escape` | Stops moving the double-clicked node |
