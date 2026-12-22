using System.Text.Json;

namespace DameDast.WorkspaceEngine;

public sealed class WidgetRegistry
{
    public const int MinimumColumns = 15;
    public const int Columns = 64;
    public const int MaximumRows = 10;
    public const int MaximumWidgets = Columns * MaximumRows;
    private readonly Dictionary<string, IWidgetProvider> providers;
    private readonly Dictionary<string, Dictionary<string, WidgetDefinition>> widgets;

    public WidgetRegistry(IEnumerable<IWidgetProvider> registrations)
    {
        providers = registrations.ToDictionary(x => x.ModuleKey, StringComparer.Ordinal);
        widgets = providers.Values.ToDictionary(x => x.ModuleKey,
            x => x.GetWidgets().ToDictionary(w => w.Key, StringComparer.Ordinal), StringComparer.Ordinal);
        foreach (var (module, definitions) in widgets)
        {
            if (definitions.Values.Any(w => w.ModuleKey != module || !w.Key.StartsWith(module + ".", StringComparison.Ordinal)))
                throw new InvalidOperationException($"Widget ownership is invalid for {module}.");
            if (providers[module].RetiredWidgets.Any(definitions.ContainsKey))
                throw new InvalidOperationException($"A retired widget is still registered for {module}.");
            if (providers[module].DefaultWidgets.Any(key => !definitions.ContainsKey(key)))
                throw new InvalidOperationException($"Default widget is unregistered for {module}.");
        }
    }

    public IReadOnlyList<WidgetDefinition> GetWidgets(string module) => widgets[module].Values.ToArray();

    public IReadOnlyList<WidgetPlacement> CreateDefault(string module)
    {
        var items = new List<WidgetPlacement>();
        foreach (var key in providers[module].DefaultWidgets)
        {
            var size = widgets[module][key].DefaultSize;
            if (providers[module] is ProductWidgets product && product.DefaultPositions.TryGetValue(key, out var position))
            {
                items.Add(new(Guid.NewGuid(), key, position.X, position.Y, size.Width, size.Height, null));
                continue;
            }
            WidgetPlacement? placement = null;
            for (var y = 0; y + size.Height <= MaximumRows && placement is null; y++)
                for (var x = 0; x + size.Width <= MinimumColumns; x++)
                {
                    var candidate = new WidgetPlacement(Guid.NewGuid(), key, x, y, size.Width, size.Height, null);
                    if (items.Any(other =>
                        candidate.PositionX < other.PositionX + other.Width &&
                        candidate.PositionX + candidate.Width > other.PositionX &&
                        candidate.PositionY < other.PositionY + other.Height &&
                        candidate.PositionY + candidate.Height > other.PositionY)) continue;
                    placement = candidate;
                    break;
                }
            items.Add(placement ?? throw new InvalidOperationException($"No room for default widget {key}."));
        }
        var fitted = Fit(module, items);
        Validate(module, fitted);
        return fitted;
    }

    public IReadOnlyList<WidgetPlacement> ImportOrDefault(string module, IReadOnlyList<LegacyWidget> legacy)
    {
        if (legacy.Count == 0) return CreateDefault(module);
        var items = new List<WidgetPlacement>();
        var ids = new HashSet<Guid>();
        foreach (var old in legacy)
        {
            if (old.Id == Guid.Empty || !ids.Add(old.Id) || !widgets[module].TryGetValue(old.WidgetKey, out var definition)) continue;
            var width = Math.Clamp(old.Width, definition.MinimumSize.Width, definition.MaximumSize.Width);
            var height = Math.Clamp(old.Height, definition.MinimumSize.Height, definition.MaximumSize.Height);
            var x = Math.Clamp(old.PositionX, 0, Columns - width);
            var y = Math.Clamp(old.PositionY, 0, MaximumRows - height);
            var candidate = new WidgetPlacement(old.Id, old.WidgetKey, x, y, width, height, null);
            if (!IsOpen(candidate))
            {
                candidate = FindOpen(candidate) ?? candidate with { PositionX=-1, PositionY=-1 };
            }
            items.Add(candidate);
            if (items.Count == MaximumWidgets) break;
        }
        if (items.Count == 0) return CreateDefault(module);
        Validate(module, items);
        return items;

        bool IsOpen(WidgetPlacement a) => items.All(b =>
            a.PositionX >= b.PositionX + b.Width || b.PositionX >= a.PositionX + a.Width ||
            a.PositionY >= b.PositionY + b.Height || b.PositionY >= a.PositionY + a.Height);

        WidgetPlacement? FindOpen(WidgetPlacement item)
        {
            for (var y = 0; y + item.Height <= MaximumRows; y++)
                for (var x = 0; x + item.Width <= Columns; x++)
                {
                    var next = item with { PositionX = x, PositionY = y };
                    if (IsOpen(next)) return next;
                }
            return null;
        }
    }

    // Remove explicitly retired widgets, preserving all other displaced legacy IDs and configuration.
    public IReadOnlyList<WidgetPlacement> Fit(string module, IReadOnlyList<WidgetPlacement> source)
    {
        var result = new List<WidgetPlacement>();
        foreach (var old in source)
        {
            if (providers[module].RetiredWidgets.Contains(old.WidgetKey)) continue;
            if (!widgets[module].TryGetValue(old.WidgetKey, out var definition)) { result.Add(old); continue; }
            var item = old with {
                Width = Math.Clamp(old.Width, definition.MinimumSize.Width, Math.Min(Columns, definition.MaximumSize.Width)),
                Height = Math.Clamp(old.Height, definition.MinimumSize.Height, Math.Min(MaximumRows, definition.MaximumSize.Height))
            };
            if (old.PositionX == -1 && old.PositionY == -1) { result.Add(item); continue; }
            bool Open(WidgetPlacement a) => a.PositionX >= 0 && a.PositionY >= 0 &&
                a.PositionX + a.Width <= Columns && a.PositionY + a.Height <= MaximumRows &&
                result.Where(b => b.PositionX >= 0 && b.PositionY >= 0).All(b =>
                    a.PositionX >= b.PositionX+b.Width || b.PositionX >= a.PositionX+a.Width ||
                    a.PositionY >= b.PositionY+b.Height || b.PositionY >= a.PositionY+a.Height);
            if (Open(item)) { result.Add(item); continue; }
            WidgetPlacement? found = null;
            for (var y=0; y+item.Height<=MaximumRows && found is null; y++)
                for (var x=0; x+item.Width<=Columns; x++)
                    if (Open(item with { PositionX=x, PositionY=y })) { found=item with { PositionX=x, PositionY=y }; break; }
            result.Add(found ?? item with { PositionX=-1, PositionY=-1 });
        }
        return result;
    }

    public void Validate(string module, IReadOnlyList<WidgetPlacement> items)
    {
        if (items.Count > MaximumWidgets)
            throw new LayoutValidationException($"A workspace can contain up to {MaximumWidgets} widgets.");
        var ids = new HashSet<Guid>();
        var cells = new bool[Columns, MaximumRows];
        foreach (var item in items)
        {
            if (item is null || item.Id == Guid.Empty || !ids.Add(item.Id))
                throw new LayoutValidationException("Widget instance IDs must be unique.");
            if (item.WidgetKey is null || !widgets[module].TryGetValue(item.WidgetKey, out var definition))
                throw new LayoutValidationException("This widget does not belong to the product.");
            if (item.Width < definition.MinimumSize.Width || item.Width > definition.MaximumSize.Width ||
                item.Height < definition.MinimumSize.Height || item.Height > definition.MaximumSize.Height ||
                (!(item.PositionX == -1 && item.PositionY == -1) &&
                 (item.PositionX < 0 || item.PositionX > Columns-item.Width || item.PositionY < 0 || item.PositionY > MaximumRows-item.Height)))
                throw new LayoutValidationException("Widget size or position is outside the grid.");
            ValidateConfiguration(item.Configuration, definition.ConfigurationSchema);
            if (item.PositionX == -1 && item.PositionY == -1) continue;
            for (var x = item.PositionX; x < item.PositionX + item.Width; x++)
                for (var y = item.PositionY; y < item.PositionY + item.Height; y++)
                {
                    if (cells[x, y]) throw new LayoutValidationException("Widgets cannot overlap.");
                    cells[x, y] = true;
                }
            ValidateConfiguration(item.Configuration, definition.ConfigurationSchema);
        }
    }

    private static void ValidateConfiguration(JsonElement? value, IReadOnlyDictionary<string, string> schema)
    {
        if (value is not { } config || config.ValueKind == JsonValueKind.Null) return;
        if (config.ValueKind != JsonValueKind.Object || config.GetRawText().Length > 4096)
            throw new LayoutValidationException("Invalid widget settings.");
        var seen = new HashSet<string>();
        foreach (var parameter in config.EnumerateObject())
        {
            if (!seen.Add(parameter.Name) || !schema.TryGetValue(parameter.Name, out var type) ||
                type switch
                {
                    "string" => parameter.Value.ValueKind != JsonValueKind.String || parameter.Value.GetString()!.Length > 80,
                    "url" => parameter.Value.ValueKind != JsonValueKind.String ||
                        parameter.Value.GetString()!.Length > 2000 ||
                        !Uri.TryCreate(parameter.Value.GetString(), UriKind.Absolute, out var uri) ||
                        (uri.Scheme != "https" && uri.Scheme != "http") || !string.IsNullOrEmpty(uri.UserInfo),
                    var enumType when enumType.StartsWith("enum:", StringComparison.Ordinal) =>
                        parameter.Value.ValueKind != JsonValueKind.String ||
                        !enumType[5..].Split(',').Contains(parameter.Value.GetString(), StringComparer.Ordinal),
                    "boolean" => parameter.Value.ValueKind is not (JsonValueKind.True or JsonValueKind.False),
                    "integer" => parameter.Value.ValueKind != JsonValueKind.Number || !parameter.Value.TryGetInt32(out _),
                    _ => true
                })
                throw new LayoutValidationException("Invalid widget settings.");
        }
    }
}

public sealed class LayoutValidationException(string message) : Exception(message);
