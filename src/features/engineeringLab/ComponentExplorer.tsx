import React, { useState } from 'react';
import { Eye, EyeOff, Crosshair, RotateCcw, ChevronDown, ChevronRight } from 'lucide-react';
import { getArchitecture } from '../../architectures/architectureRegistry';
import { useArchitectureStore } from '../../stores/architectureStore';
import { useAssemblyStore } from '../../stores/assemblyStore';

export const ComponentExplorer: React.FC = () => {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState('');

  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const archDef = getArchitecture(activeArch);
  const registry = archDef.components;

  const selectedId = useAssemblyStore((s) => s.selectedComponentId);
  const multiSelectedIds = useAssemblyStore((s) => s.multiSelectedIds);
  const hiddenIds = useAssemblyStore((s) => s.hiddenComponentIds);
  const isolatedId = useAssemblyStore((s) => s.isolatedComponentId);
  const selectComponent = useAssemblyStore((s) => s.selectComponent);
  const toggleVisibility = useAssemblyStore((s) => s.toggleVisibility);
  const setCategoryVisibility = useAssemblyStore((s) => s.setCategoryVisibility);
  const isolateComponent = useAssemblyStore((s) => s.isolateComponent);
  const resetVisibility = useAssemblyStore((s) => s.resetVisibility);

  // Preserve unique categories in registry order
  const categories = Array.from(new Set(registry.map((c) => c.category)));
  const q = filter.trim().toLowerCase();

  const toggleGroup = (cat: string) =>
    setCollapsed((s) => ({ ...s, [cat]: !s[cat] }));

  return (
    <aside className="lab-panel lab-explorer" aria-label="Component Explorer">
      <div className="panel-header">
        <div>
          <div className="mono-label">{archDef.code} · {archDef.shortLabel}</div>
          <div className="panel-title">Component Tree ({registry.length})</div>
        </div>
        <button
          type="button"
          className="icon-btn"
          title="Restore all visibility & isolation"
          onClick={resetVisibility}
        >
          <RotateCcw size={13} />
        </button>
      </div>

      <div className="explorer-search">
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search parts or ID... (Shift+Click multi)"
          className="eng-input"
        />
      </div>

      <div className="explorer-tree">
        {categories.map((cat) => {
          const items = registry.filter(
            (c) =>
              c.category === cat &&
              (!q ||
                c.name.toLowerCase().includes(q) ||
                c.partNumber.toLowerCase().includes(q) ||
                c.id.toLowerCase().includes(q))
          );
          if (items.length === 0) return null;
          const isOpen = !collapsed[cat];
          const allHidden = items.every((i) => hiddenIds.includes(i.id));

          return (
            <div key={cat} className="tree-group">
              <div className="tree-group-row">
                <button
                  type="button"
                  className="tree-group-toggle"
                  onClick={() => toggleGroup(cat)}
                >
                  {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  <span>{cat}</span>
                  <span className="mono-count">{items.length}</span>
                </button>
                <button
                  type="button"
                  className="icon-btn-xs"
                  title={allHidden ? 'Show group' : 'Hide group'}
                  onClick={() =>
                    setCategoryVisibility(
                      items.map((i) => i.id),
                      allHidden
                    )
                  }
                >
                  {allHidden ? <EyeOff size={12} /> : <Eye size={12} />}
                </button>
              </div>

              {isOpen && (
                <div className="tree-items">
                  {items.map((item) => {
                    const isSelected = selectedId === item.id || multiSelectedIds.includes(item.id);
                    const isHidden = hiddenIds.includes(item.id);
                    const isIsolated = isolatedId === item.id;

                    return (
                      <div
                        key={item.id}
                        className={`tree-item ${isSelected ? 'selected' : ''} ${
                          isHidden ? 'dimmed' : ''
                        }`}
                      >
                        <button
                          type="button"
                          className="tree-item-select"
                          onClick={(e) => selectComponent(item.id, e.shiftKey)}
                          title={`${item.partNumber} — ${item.name}`}
                        >
                          <span className="tree-item-dot" />
                          <span className="tree-item-name">{item.name}</span>
                        </button>
                        <div className="tree-item-actions">
                          <button
                            type="button"
                            className={`icon-btn-xs ${isIsolated ? 'active-accent' : ''}`}
                            title="Isolate component"
                            onClick={() => isolateComponent(item.id)}
                          >
                            <Crosshair size={11} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn-xs"
                            title={isHidden ? 'Show component' : 'Hide component'}
                            onClick={() => toggleVisibility(item.id)}
                          >
                            {isHidden ? <EyeOff size={11} /> : <Eye size={11} />}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};
