export const DESK_COLUMNS = 24,
  DESK_ROWS = 12;
export const MAX_DESK_ROWS = 864;
export const WORKBENCH_ID = "dc7da320-bd12-4e87-a4fb-06b79f2b9f40";
export const widgetCatalog = [
  { type: "search", title: "Google search", glyph: "search" },
  { type: "googleServices", title: "Google services", glyph: "apps" },
  { type: "shortcut", title: "App shortcut", glyph: "link" },
  { type: "image", title: "Photo", glyph: "photo" },
  { type: "plainCalendar", title: "Simple calendar", glyph: "calendar" },
  { type: "link", title: "Website link", glyph: "link" },
  { type: "calculator", title: "Calculator", glyph: "calculator" },
  { type: "keyGenerator", title: "Random key", glyph: "key" },
  { type: "stopwatch", title: "Stopwatch & timer", glyph: "clock" },
  { type: "clock", title: "Clock and date", glyph: "clock" },
  { type: "pet", title: "Desk pet", glyph: "pet" },
  {
    type: "summary",
    title: "Money overview",
    page: "overview",
    glyph: "wallet",
  },
  { type: "notes", title: "Notes", page: "notes", glyph: "notes" },
  { type: "accounts", title: "Accounts", page: "accounts", glyph: "accounts" },
  {
    type: "installments",
    title: "Installments",
    page: "installments",
    glyph: "installments",
  },
  { type: "tasks", title: "Tasks", page: "tasks", glyph: "tasks" },
  { type: "goals", title: "Savings goals", page: "goals", glyph: "goals" },
  { type: "markets", title: "Selected prices", page: "market", glyph: "market" },
  {
    type: "allocation",
    title: "Budgets",
    page: "budgets",
    glyph: "budgets",
  },
  {
    type: "assets",
    title: "Assets",
    page: "assets",
    glyph: "assets",
  },
  {
    type: "receivables",
    title: "Money lent",
    page: "receivables",
    glyph: "receivables",
  },
  {
    type: "reminders",
    title: "Reminders",
    page: "reminders",
    glyph: "reminders",
  },
];
export const shortcutPages = {
  overview:"Overview", notes:"Notes", tasks:"Tasks", calendar:"Calendar", projects:"Projects", habits:"Routines", bookmarks:"Saved links", accounts:"Accounts", transactions:"Transactions", budgets:"Budgets", goals:"Savings goals", reminders:"Reminders", assets:"Assets", market:"Market", installments:"Installments and fixed expenses", monthlyExpenses:"Monthly expenses", receivables:"Money lent", connected:"Connected", suggestions:"Suggestions", locked:"Locked assets", reports:"Reports", settings:"Settings"
};
export function legacyStandardSize(type) {
  if (type === "shortcut") return { width: 1, height: 1 };
  if (type === "search") return { width: 8, height: 1 };
  return { width: 4, height: ["plainCalendar", "calculator", "keyGenerator", "allocation"].includes(type) ? 3 : 2 };
}
export function standardSize(type) {
  if(type==="stopwatch")return {width:8,height:5};
  if (["shortcut", "pet"].includes(type)) return { width: 2, height: 2 };
  const previous = legacyStandardSize(type);
  return { width: previous.width * 2, height: previous.height * 2 };
}
export const deskBackgrounds = [
  { id: "gold", label: "Turquoise", image: "/investment-gold.webp" },
  { id: "portfo", label: "Purple", image: "/investment-portfo.webp" },
  { id: "funds", label: "Dark blue", image: "/investment-funds.webp" },
  { id: "smart", label: "Blue", image: "/investment-smart.webp" },
  { id: "gray", label: "Gray", image: "/card-gray.webp" },
];
export const validDeskArtwork = value => value == null || deskBackgrounds.some(item => item.id === value);
export function changeWorkbenchAppearance(layout, id, backgroundArtwork) {
  if (!validDeskArtwork(backgroundArtwork) || !layout.widgets.some(widget => widget.id === id))
    throw Error("Invalid workbench card.");
  return validateWorkbench({ ...layout, widgets: layout.widgets.map(widget => widget.id === id ? { ...widget, backgroundArtwork } : widget) });
}
export const deskColors = ["#4338ca", "#ffdf00", "#d93d3d", "#f4f3ef", "#202124"];
export const deskColorNames = ["Indigo blue", "Canary yellow", "Red", "Matte white", "Matte black"];
export const shortcutColors = {
  overview:"#4f46e5", notes:"#d99b00", tasks:"#219f76", calendar:"#d95769", projects:"#8b5cf6", habits:"#367c61", bookmarks:"#b66c3d",
  accounts:"#3575e5", transactions:"#0f9488", budgets:"#ea8b26", goals:"#cf4f83", reminders:"#9b59b6",
  assets:"#5968d5", market:"#1f9ca3", installments:"#bf9b27", monthlyExpenses:"#cf7244",
  receivables:"#41a37a", connected:"#7887bd", suggestions:"#d59331", locked:"#768398", reports:"#6f82c7", settings:"#697686",
};
const validId = (id) =>
  typeof id === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) &&
  !/^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(id);
export const validDeskColor = (color) =>
  color === null || /^#[0-9a-f]{6}$/i.test(color ?? "");
export const overlaps = (a, b) =>
  a.x < b.x + b.width &&
  a.x + a.width > b.x &&
  a.y < b.y + b.height &&
  a.y + a.height > b.y;
export function canPlace(layout, rect, exceptId = null) {
  return (
    [rect.x, rect.y, rect.width, rect.height].every(Number.isInteger) &&
    rect.x >= 0 &&
    rect.y >= 0 &&
    rect.width >= 1 &&
    rect.height >= 1 &&
    rect.width <= (layout.columns || DESK_COLUMNS) &&
    rect.height <= (layout.rows || DESK_ROWS) &&
    rect.x <= (layout.columns || DESK_COLUMNS) - rect.width &&
    rect.y <= (layout.rows || DESK_ROWS) - rect.height &&
    !layout.widgets.some((w) => w && w.id !== exceptId && overlaps(w, rect))
  );
}
export function validateWorkbench(layout) {
  if(layout?.widgets?.filter(w=>w.type==='stopwatch').length>1)throw Error('Only one stopwatch card is allowed.');
  if (
    !layout ||
    ![1,2,3].includes(layout.version) ||
    layout.columns !== (layout.version === 3 ? DESK_COLUMNS : 12) ||
    (!Number.isInteger(layout.rows) || (layout.version === 1 ? layout.rows !== 6 : layout.rows < (layout.version === 3 ? 12 : 6) || layout.rows > (layout.version === 3 ? MAX_DESK_ROWS : 72))) ||
    !validDeskColor(layout.background) ||
    !Array.isArray(layout.widgets) ||
    layout.widgets.length > 72 || layout.widgets.filter(w => w?.type === "image").length > MAX_DESK_IMAGES
  )
    throw Error("Invalid workbench layout.");
  const ids = new Set();
  for (const w of layout.widgets) {
    if (
      !w ||
      !validId(w.id) ||
      ids.has(w.id) ||
      (!widgetCatalog.some((c) => c.type === w.type) && w.type !== "canvas") ||
      !validDeskColor(w.background) || !validDeskArtwork(w.backgroundArtwork) ||
      (w.title != null &&
        (typeof w.title !== "string" ||
          w.title.length > 60 ||
          w.title !== w.title.trim())) ||
      (w.referenceId != null &&
        (!validId(w.referenceId) || !["notes", "canvas"].includes(w.type))) ||
      (w.devices != null &&
        (typeof w.devices !== "object" ||
          Object.keys(w.devices).some(
            (k) => !["phone", "tablet", "desktop"].includes(k),
          ) ||
          Object.values(w.devices).some((v) => typeof v !== "boolean"))) ||
      (layout.version === 2 && (w.width !== legacyStandardSize(w.type).width || w.height !== legacyStandardSize(w.type).height)) ||
      (layout.version === 3 && w.height > DESK_ROWS) ||
      !canPlace(layout, w, w.id)
    )
      throw Error("Invalid workbench card.");
    ids.add(w.id);
    validateToolOptions(w.type, w.options);
  }
  if (layout.deviceLayouts != null) {
    if (layout.version !== 3 || typeof layout.deviceLayouts !== "object" || Array.isArray(layout.deviceLayouts))
      throw Error("Invalid workbench layout.");
    for (const [device, positions] of Object.entries(layout.deviceLayouts)) {
      const columns = device === "phone" ? 8 : device === "tablet" ? 16 : 0;
      if (!columns || !Array.isArray(positions) || positions.length > 72)
        throw Error("Invalid workbench layout.");
      const placed = new Set();
      for (const position of positions) {
        if (!position || !ids.has(position.id) || placed.has(position.id) || position.height > DESK_ROWS ||
            !canPlace({ columns, rows: MAX_DESK_ROWS * 3, widgets: positions }, position, position.id))
          throw Error("Invalid workbench card.");
        placed.add(position.id);
      }
    }
  }
  return layout;
}
const defaultCard = (n, type, options = null) => ({
  id: `735adba9-2173-4dc3-899b-${String(n).padStart(12,"0")}`, type, x:0, y:0, ...standardSize(type), background:null, title:null, referenceId:null, options,
});
export function packStandardWidgets(widgets, columns = DESK_COLUMNS) {
  const result = [];
  for (const widget of widgets) {
    const size = standardSize(widget.type), width = Math.min(columns, widget.width ?? size.width), height = widget.height ?? size.height;
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || height > 12)
      throw Error("Enter a valid component size.");
    let placed = false;
    for (let y = 0; !placed && y <= MAX_DESK_ROWS * 3 - height; y++) for (let x = 0; x <= columns - width; x++) {
      const rect = { x, y, width, height };
      if (!result.some(other => overlaps(other, rect))) { result.push({ ...widget, ...rect }); placed = true; break; }
    }
    if (!placed) throw Error("Not enough room for this component.");
  }
  return result;
}
function normalizePetHomes(layout) {
  const petIds=new Set(layout.widgets.filter(widget=>widget.type==='pet').map(widget=>widget.id));
  if(!petIds.size)return layout;
  const compact=(items,columns,rows)=>{
    const widgets=items.map(item=>({...item}));
    for(let i=0;i<widgets.length;i++){
      const widget=widgets[i];if(!petIds.has(widget.id))continue;
      const next={...widget,width:2,height:2,x:Math.min(widget.x,columns-2),y:Math.min(widget.y,rows-2)};
      const grid={columns,rows,widgets};
      if(!canPlace(grid,next,widget.id))Object.assign(next,firstFreeSpace({...grid,widgets:widgets.filter(w=>w.id!==widget.id)},2,2));
      widgets[i]=next;
    }
    return widgets;
  };
  const widgets=compact(layout.widgets,DESK_COLUMNS,MAX_DESK_ROWS);
  const deviceLayouts=layout.deviceLayouts?Object.fromEntries(Object.entries(layout.deviceLayouts).map(([device,positions])=>[device,compact(positions,device==='phone'?8:16,MAX_DESK_ROWS*3)])):layout.deviceLayouts;
  return {...layout,widgets,deviceLayouts,rows:Math.max(layout.rows,...widgets.map(w=>w.y+w.height))};
}
export function standardWorkbench(layout, includeLegacyTools = true) {
  validateWorkbench(layout);
  layout = { ...layout, widgets: layout.widgets.filter(widget => widget.type !== "canvas" && !(widget.type === "shortcut" && widget.options?.page === "canvas")) };
  const ordered = layout.version === 1 ? [...layout.widgets].sort((a,b)=>a.y-b.y||a.x-b.x) : layout.widgets;
  const widgets = ordered.map(widget => {
    if (layout.version === 3) return widget.type === "shortcut" && widget.width === 1 && widget.height === 1 ? {...widget,width:2,height:2} : {...widget};
    const size = layout.version === 1 ? legacyStandardSize(widget.type) : widget;
    return { ...widget, width: widget.type === "shortcut" ? 2 : size.width * 2, height: widget.type === "shortcut" ? 2 : size.height * 2 };
  });
  if (layout.version === 1 && includeLegacyTools) {
    const additions = [defaultCard(101,"search"), ...["notes","tasks","calendar","projects"].map((page,index)=>defaultCard(102+index,"shortcut",{page}))];
    widgets.unshift(...additions.filter(candidate => !widgets.some(widget=>widget.id===candidate.id)).slice(0,Math.max(0,72-widgets.length)));
  }
  const migrated=layout.version!==3 || widgets.some((w,i)=>w.width!==ordered[i]?.width || w.height!==ordered[i]?.height);
  const packed = migrated?packStandardWidgets(widgets):widgets;
  return validateWorkbench(normalizePetHomes({ ...layout, version:3, columns:DESK_COLUMNS, rows:Math.max(DESK_ROWS,layout.version===3?layout.rows:0,...packed.map(widget=>widget.y+widget.height)), widgets:packed }));
}
export function resizeWorkbenchWidget(layout, id, width, height, x = undefined) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || width > DESK_COLUMNS || height < 1 || height > DESK_ROWS)
    throw Error("Enter a valid component size.");
  const base = standardWorkbench(layout);
  if (!base.widgets.some(widget=>widget.id === id)) throw Error("Invalid workbench card.");
  const widget=base.widgets.find(w=>w.id===id);
  return placeWorkbenchWidget(base,{...widget,width,height,x:x??widget.x});
}
function placeWorkbenchWidget(layout,widget) {
  const next={...layout,rows:Math.max(DESK_ROWS,layout.rows,widget.y+widget.height)};
  if(next.rows>MAX_DESK_ROWS || !canPlace(next,widget,widget.id))throw Error('That space is occupied. Choose another position or size.');
  return validateWorkbench({...next,widgets:layout.widgets.map(w=>w.id===widget.id?widget:w)});
}
export function moveWorkbenchWidget(layout,id,x,y) {
  const base=standardWorkbench(layout),widget=base.widgets.find(w=>w.id===id);
  if(!widget)throw Error('Invalid workbench card.');
  return placeWorkbenchWidget(base,{...widget,x,y});
}
// Keep stationary cards in place. Move intersecting cards to the nearest free cells.
export function arrangeDeviceWorkbenchWidget(layout, device, id, rectangle) {
  const view = deviceWorkbench(layout, device);
  const target = { ...view.widgets.find(widget => widget.id === id), ...rectangle };
  const maxRows = MAX_DESK_ROWS * (device === "desktop" ? 1 : 3);
  const grid = { columns: view.columns, rows: maxRows, widgets: [] };
  if (!target.id || target.height > DESK_ROWS || !canPlace(grid, target))
    throw Error("That space is occupied. Choose another position or size.");

  const neighbors = view.widgets.filter(widget => widget.id !== id);
  const displaced = neighbors.filter(widget => overlaps(widget, target));
  if (!displaced.length) return changeDeviceWorkbenchWidget(layout, device, id, rectangle);

  grid.widgets = [target, ...neighbors.filter(widget => !overlaps(widget, target))];
  for (const widget of displaced) {
    let spot;
    for (let distance = 1; !spot && distance < maxRows + view.columns; distance++) {
      const minY = Math.max(0, widget.y - distance);
      const maxY = Math.min(maxRows - widget.height, widget.y + distance);
      for (let y = minY; y <= maxY && !spot; y++) {
        const offset = distance - Math.abs(y - widget.y);
        for (const x of [widget.x - offset, widget.x + offset]) {
          const candidate = { ...widget, x, y };
          if (canPlace(grid, candidate)) { spot = candidate; break; }
        }
      }
    }
    if (!spot) throw Error("Not enough room for this component.");
    grid.widgets.push(spot);
  }

  const positions = new Map(grid.widgets.map(widget => [widget.id, widget]));
  if (device === "desktop") {
    const widgets = layout.widgets.map(widget => positions.get(widget.id) || widget);
    return validateWorkbench({ ...layout, rows: Math.max(layout.rows, ...widgets.map(widget => widget.y + widget.height)), widgets });
  }
  const devicePositions = view.widgets.map(widget => {
    const { id, x, y, width, height } = positions.get(widget.id);
    return { id, x, y, width, height };
  });
  return validateWorkbench({ ...layout, deviceLayouts: { ...layout.deviceLayouts, [device]: devicePositions } });
}
// Touch gestures edit the same grid that is displayed, without mixing in desktop coordinates.
export function changeDeviceWorkbenchWidget(layout, device, id, rectangle) {
  const base = standardWorkbench(layout);
  if (device === "desktop") {
    const widget = base.widgets.find(widget => widget.id === id);
    if (!widget) throw Error("Invalid workbench card.");
    return placeWorkbenchWidget(base, { ...widget, ...rectangle });
  }
  const view = deviceWorkbench(base, device);
  const widget = view.widgets.find(widget => widget.id === id);
  if (!widget) throw Error("Invalid workbench card.");
  const next = { ...widget, ...rectangle };
  if (next.height > DESK_ROWS || !canPlace({ ...view, rows: MAX_DESK_ROWS * 3 }, next, id))
    throw Error("That space is occupied. Choose another position or size.");
  const positions = view.widgets.map(widget => {
    const { id, x, y, width, height } = widget.id === next.id ? next : widget;
    return { id, x, y, width, height };
  });
  return validateWorkbench({ ...base, deviceLayouts: { ...base.deviceLayouts, [device]: positions } });
}
export function removeWorkbenchWidget(layout, id) {
  const next = { ...layout, widgets: layout.widgets.filter(widget => widget.id !== id) };
  if (next.deviceLayouts) next.deviceLayouts = Object.fromEntries(Object.entries(next.deviceLayouts)
    .map(([device, positions]) => [device, positions.filter(position => position.id !== id)]));
  return standardWorkbench(next);
}
export function addWorkbenchWidget(layout,widget) {
  const base=standardWorkbench(layout),space=firstFreeSpace({...base,rows:MAX_DESK_ROWS},widget.width,widget.height);
  if(!space)throw Error('Not enough room for this component.');
  return validateWorkbench({...base,rows:Math.max(base.rows,space.y+space.height),widgets:[...base.widgets,{...widget,...space}]});
}
export function defaultWorkbench() {
  const widgets = packStandardWidgets([
    defaultCard(101,"search"), ...["notes","tasks","calendar","projects"].map((page,index)=>defaultCard(102+index,"shortcut",{page})),
    defaultCard(108,"markets"),defaultCard(1,"clock"),defaultCard(2,"plainCalendar"),defaultCard(107,"googleServices"),defaultCard(3,"summary"),defaultCard(4,"pet"),defaultCard(5,"notes"),defaultCard(6,"tasks"),defaultCard(109,"stopwatch")
  ]);
  return standardWorkbench({version:3, columns:DESK_COLUMNS, rows:Math.max(DESK_ROWS,...widgets.map(widget=>widget.y+widget.height)), background:null, widgets});
}
export function firstFreeSpace(layout, width, height) {
  for (let y = 0; y <= layout.rows - height; y++)
    for (let x = 0; x <= layout.columns - width; x++)
      if (canPlace(layout, { x, y, width, height }))
        return { x, y, width, height };
  return null;
}
export function changedRectangle(widget, dx, dy, resize = false) {
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  return resize
    ? {
        ...widget,
        width: clamp(widget.width + dx, 1, 12 - widget.x),
        height: clamp(widget.height + dy, 1, 6 - widget.y),
      }
    : {
        ...widget,
        x: clamp(widget.x + dx, 0, 12 - widget.width),
        y: clamp(widget.y + dy, 0, 6 - widget.height),
      };
}
export function replaceWidget(layout, widget) {
  if (!canPlace(layout, widget, widget.id))
    throw Error("That space is occupied. Choose another position or size.");
  return validateWorkbench({
    ...layout,
    widgets: layout.widgets.map((w) => (w.id === widget.id ? widget : w)),
  });
}
export function deskContrast(color) {
  if (!color) return null;
  const rgb = [1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722 > 0.179
    ? "#18392e"
    : "#f2f6f3";
}
export function workbenchRecord(records) {
  return records.find((r) => !r.deleted && r.kind === "workbench") || null;
}

export const deskDevices = {
  phone: { columns: 8, rows: 36 },
  tablet: { columns: 16, rows: 18 },
  desktop: { columns: 24, rows: 12 },
};
export const deviceForWidth = width => width < 600 ? "phone" : width < 1100 ? "tablet" : "desktop";
export function widgetVisibleOnDevice(widget, device) {
  return !!deskDevices[device];
}
export function deviceWorkbench(layout, device = "desktop") {
  validateWorkbench(layout);
  if (!deskDevices[device]) throw Error("Invalid device.");
  const grid = layout.version === 3 ? deskDevices[device] : { columns:deskDevices[device].columns / 2, rows:deskDevices[device].rows / 2 },
    widgets = [];
  const candidates = layout.widgets.filter(
    (w) => widgetVisibleOnDevice(w, device),
  );
  if (layout.version === 3) {
    if(device==='desktop')return {...layout,widgets:candidates.map(w=>({...w})),device};
    const positions = new Map((layout.deviceLayouts?.[device] || []).map(position => [position.id, position]));
    const packed = candidates.filter(widget => positions.has(widget.id)).map(widget => ({ ...widget, ...positions.get(widget.id) }));
    for(const widget of candidates){
      if (positions.has(widget.id)) continue;
      const width=Math.min(grid.columns,widget.width),preferred=Math.min(grid.columns-width,Math.round(widget.x*grid.columns/DESK_COLUMNS));let placed=false;
      for(let y=widget.y;!placed&&y<MAX_DESK_ROWS*3;y++)for(const x of [preferred,...Array.from({length:grid.columns-width+1},(_,i)=>i).filter(x=>x!==preferred)]){
        const rect={x,y,width,height:widget.height};if(!packed.some(other=>overlaps(other,rect))){packed.push({...widget,...rect});placed=true;break;}
      }
      if(!placed)throw Error('Not enough room for this component.');
    }
    const byId = new Map(packed.map(widget => [widget.id, widget]));
    return { ...layout, columns:grid.columns, rows:Math.max(layout.rows,...packed.map(widget=>widget.y+widget.height)), widgets:candidates.map(widget => byId.get(widget.id)), device };
  }
  if (device === "desktop") return { ...layout, widgets: candidates, device };
  for (const w of candidates) {
    const width = Math.min(grid.columns, w.width),
      height = w.height;
    let found = null;
    for (let y = 0; y <= grid.rows - height && !found; y++)
      for (let x = 0; x <= grid.columns - width; x++) {
        const rect = { x, y, width, height };
        if (!widgets.some((a) => overlaps(a, rect))) {
          found = rect;
          break;
        }
      }
    // Use extra rows if a narrow-screen packing has gaps; never silently drop a card.
    if (!found)
      found = {
        x: 0,
        y: Math.max(0, ...widgets.map((a) => a.y + a.height)),
        width,
        height,
      };
    widgets.push({ ...w, ...found });
  }
  return {
    ...layout,
    ...grid,
    rows: Math.max(grid.rows, ...widgets.map((w) => w.y + w.height)),
    widgets,
    device,
  };
}
import { validateToolOptions, MAX_DESK_IMAGES } from "./desk-tools.js";
