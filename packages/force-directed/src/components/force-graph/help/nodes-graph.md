## Nodes

- **Add a node:** double-click empty space, or press **Add node**. It is labelled with the date and time and takes the
  colour under **New nodes** in the settings.
- **Move a node:** drag it.
- **Edit a node:** click it. Its label (up to 50 characters) and colour can be changed in the panel on the left, which
  also lists its links.
- **Delete a node:** select it and press `Delete` or `Backspace`, or use **Delete node**. Its links
  go with it.

## Links

- **Connect two nodes:** select one, then `Shift`+click the other. `Shift`+click again to disconnect
  them.
- **One link each way:** two nodes hold at most one link in each direction. Adding another in the same direction
  replaces it.
- **Edit a link:** click it, anywhere close to its line. Change its label, colour, curve or animation in the panel on
  the left.
- **Reverse or remove it** from the same panel.

## Copy a look

Clicking something copies its look to whatever you create next, so you can repeat a style without picking it again:

- Click a node: its colour becomes the colour of **New nodes**. Double-click empty space to add a node just like it.
- Click a link: its curve, animation and colour become those of **New links**. The next link you connect with
  `Shift`+click looks the same.

You can also set both in the settings, under **New nodes** and **New links**. A link without a colour of its own
follows the light or dark mode; **Follow the color mode** brings new links back to that.

## Several nodes at once

- **Select a group:** hold `Shift` and drag on empty space. Every node the box touches is selected.
- **Add or remove one:** with several selected, `Shift`+click a node.
- **Move them together:** drag any selected node. The others follow, keeping their layout.
- **Delete them:** press `Delete`, or use **Delete nodes**.

## Arrange

**Arrange** lays the graph out again with a force layout, starting from where the nodes are: linked nodes pull
together, and every node keeps clear of the others, so labels stop overlapping. Selected nodes stay where they are, so
select the ones you placed by hand first. Only positions change.

## View

- **Pan:** drag empty space.
- **Zoom:** scroll, or use **+** and **−** in the bottom-left corner.
- **Fit:** **⤢** brings every node into view.

## Graphs

Open the settings (the cog) to manage graphs. Each keeps its own nodes, links and view.

- **Graph** switches between them. The sample graphs are where you start.
- **Label** renames the graph shown.
- **New graph** starts an empty one. **Delete graph** removes the one shown, after asking.
- **Download** saves the graph as JSON, named after its label. **Load file** replaces the graph shown with a file.
- **Pin** keeps the settings open while you work.

## Keyboard

| Key                      | Does                                              |
| ------------------------ | ------------------------------------------------- |
| `Escape`                 | Clears the selection                              |
| `Delete` or `Backspace`  | Removes the selected nodes or link                |
| `Shift`+click a node     | Connects or disconnects it, or adds it to a group |
| `Shift`+drag empty space | Selects every node in a box                       |

## For AI agents

In browsers with [WebMCP](https://webmachinelearning.github.io/webmcp/), agents can read the graph and add, move,
restyle, link, reverse and delete nodes and links through the page's tools, as you would.
