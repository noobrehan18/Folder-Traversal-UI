import { memo, useState } from 'react'
import {
  ChevronRight,
  File,
  Folder as FolderIcon,
  FolderOpen,
  FolderPlus,
  FilePlus2,
  Pencil,
  Trash2,
} from 'lucide-react'

const INDENT_SIZE = 16

const Folder = memo(function Folder({
  node,
  level,
  expandedIds,
  selectedId,
  editingId,
  draftName,
  searchQuery,
  onToggle,
  onSelect,
  onMoveSelection,
  onRenameStart,
  onRenameChange,
  onRenameSubmit,
  onRenameCancel,
  onDelete,
  onCreate,
  dragNodeId,
  dropTarget,
  onDragStartNode,
  onDragHoverNode,
  onDropOnNode,
  onContextMenuNode,
}) {
  const [isHovered, setIsHovered] = useState(false)

  const isExpanded = expandedIds.has(node.id)
  const isSelected = selectedId === node.id
  const isEditing = editingId === node.id
  const isDragging = dragNodeId === node.id
  const isDropInside = dropTarget?.nodeId === node.id && dropTarget?.mode === 'inside'
  const isDropBefore = dropTarget?.nodeId === node.id && dropTarget?.mode === 'before'
  const isDropAfter = dropTarget?.nodeId === node.id && dropTarget?.mode === 'after'

  const baseRowClass =
    'group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left outline-none transition-all duration-200 ease-in-out'
  const activeRowClass = isSelected
    ? 'bg-cyan-400/15 text-cyan-200 ring-1 ring-cyan-300/40'
    : 'text-slate-200 hover:bg-slate-700/45 hover:text-slate-100'
  const dragRowClass = isDragging
    ? 'opacity-50 ring-1 ring-slate-500/60'
    : isDropInside
      ? 'bg-emerald-400/15 ring-1 ring-emerald-300/60'
      : ''

  const iconClass = 'h-4 w-4 shrink-0'
  const canDelete = node.id !== 'root'
  const centerDropMode = node.isFolder ? 'inside' : 'before'

  const renderNodeName = () => {
    const query = searchQuery.trim()
    if (!query) {
      return <span className="truncate text-sm tracking-wide">{node.name}</span>
    }

    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const matcher = new RegExp(`(${escaped})`, 'ig')
    const segments = node.name.split(matcher)

    return (
      <span className="truncate text-sm tracking-wide">
        {segments.map((segment, index) => {
          const isHit = segment.toLowerCase() === query.toLowerCase()
          return isHit ? (
            <mark key={`${node.id}-${segment}-${index}`} className="rounded bg-cyan-300/25 px-0.5 text-cyan-100">
              {segment}
            </mark>
          ) : (
            <span key={`${node.id}-${segment}-${index}`}>{segment}</span>
          )
        })}
      </span>
    )
  }

  const handleRowKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (node.isFolder) {
        onToggle(node.id)
      }
      onSelect(node.id)
    }

    if (event.key === 'ArrowRight' && node.isFolder && !isExpanded) {
      event.preventDefault()
      onToggle(node.id, true)
    }

    if (event.key === 'ArrowLeft' && node.isFolder && isExpanded) {
      event.preventDefault()
      onToggle(node.id, false)
    }

    if (event.key === 'F2' && node.id !== 'root') {
      event.preventDefault()
      onRenameStart(node.id, node.name)
    }

    if (event.key === 'Delete' && canDelete) {
      event.preventDefault()
      onDelete(node.id)
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      onMoveSelection(1)
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      onMoveSelection(-1)
    }
  }

  return (
    <li
      className="select-none"
      role="treeitem"
      aria-expanded={node.isFolder ? isExpanded : undefined}
      aria-level={level + 1}
      aria-selected={isSelected}
    >
      <div style={{ paddingLeft: `${level * INDENT_SIZE}px` }}>
        <div className="relative">
          <div
            className="absolute inset-x-0 top-0 h-2"
            onDragOver={(event) => {
              event.preventDefault()
              onDragHoverNode(node.id, 'before')
            }}
            onDrop={(event) => {
              event.preventDefault()
              onDropOnNode(node.id, 'before')
            }}
          />

          <div
            className={`${baseRowClass} ${activeRowClass} ${dragRowClass}`}
            tabIndex={0}
            draggable={node.id !== 'root' && !isEditing}
            onClick={() => {
              onSelect(node.id)
              if (node.isFolder) {
                onToggle(node.id)
              }
            }}
            onContextMenu={(event) => onContextMenuNode(event, node.id)}
            onDragStart={(event) => {
              if (node.id === 'root' || isEditing) {
                event.preventDefault()
                return
              }

              event.dataTransfer.effectAllowed = 'move'
              onDragStartNode(node.id)
            }}
            onDragEnd={() => {
              onDragHoverNode(null, null)
              onDragStartNode(null)
            }}
            onDragOver={(event) => {
              event.preventDefault()
              onDragHoverNode(node.id, centerDropMode)
            }}
            onDrop={(event) => {
              event.preventDefault()
              onDropOnNode(node.id, centerDropMode)
            }}
            onKeyDown={handleRowKeyDown}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
          {node.isFolder ? (
            <ChevronRight
              className={`${iconClass} transition-transform duration-200 ${
                isExpanded ? 'rotate-90 text-cyan-200' : 'text-slate-400'
              }`}
            />
          ) : (
            <span className="w-4" aria-hidden="true" />
          )}

          {node.isFolder ? (
            isExpanded ? (
              <FolderOpen className={`${iconClass} text-amber-300`} />
            ) : (
              <FolderIcon className={`${iconClass} text-amber-300`} />
            )
          ) : (
            <File className={`${iconClass} text-slate-400`} />
          )}

          {isEditing ? (
            <input
              autoFocus
              value={draftName}
              onChange={(event) => onRenameChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  onRenameSubmit(node.id)
                }
                if (event.key === 'Escape') {
                  onRenameCancel()
                }
              }}
              onBlur={() => onRenameSubmit(node.id)}
              className="w-full rounded-md border border-cyan-300/50 bg-slate-900/80 px-2 py-1 text-sm text-slate-100 outline-none"
              aria-label="Rename item"
            />
          ) : (
            renderNodeName()
          )}

          {!isEditing && (isHovered || isSelected) && (
            <div className="ml-auto flex items-center gap-1">
              {node.isFolder && (
                <>
                  <button
                    type="button"
                    className="rounded-md p-1 text-slate-300 transition-colors hover:bg-slate-600/70 hover:text-cyan-200"
                    onClick={(event) => {
                      event.stopPropagation()
                      onCreate(node.id, true)
                    }}
                    aria-label="Add folder"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    className="rounded-md p-1 text-slate-300 transition-colors hover:bg-slate-600/70 hover:text-cyan-200"
                    onClick={(event) => {
                      event.stopPropagation()
                      onCreate(node.id, false)
                    }}
                    aria-label="Add file"
                  >
                    <FilePlus2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
              {node.id !== 'root' && (
                <>
                  <button
                    type="button"
                    className="rounded-md p-1 text-slate-300 transition-colors hover:bg-slate-600/70 hover:text-cyan-200"
                    onClick={(event) => {
                      event.stopPropagation()
                      onRenameStart(node.id, node.name)
                    }}
                    aria-label="Rename item"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    className="rounded-md p-1 text-slate-300 transition-colors hover:bg-red-500/30 hover:text-red-200"
                    onClick={(event) => {
                      event.stopPropagation()
                      onDelete(node.id)
                    }}
                    aria-label="Delete item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          )}
          </div>

          <div
            className="absolute inset-x-0 bottom-0 h-2"
            onDragOver={(event) => {
              event.preventDefault()
              onDragHoverNode(node.id, 'after')
            }}
            onDrop={(event) => {
              event.preventDefault()
              onDropOnNode(node.id, 'after')
            }}
          />

          {isDropBefore && <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 rounded bg-emerald-300 shadow-[0_0_14px_rgba(110,231,183,0.9)]" />}
          {isDropAfter && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 rounded bg-emerald-300 shadow-[0_0_14px_rgba(110,231,183,0.9)]" />}
        </div>
      </div>

      {node.isFolder && (
        <div
          className={`grid overflow-hidden transition-all duration-300 ease-in-out ${
            isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-50'
          }`}
        >
          <ul className="min-h-0" role="group">
            {node.children.map((child) => (
              <Folder
                key={child.id}
                node={child}
                level={level + 1}
                expandedIds={expandedIds}
                selectedId={selectedId}
                editingId={editingId}
                draftName={draftName}
                searchQuery={searchQuery}
                onToggle={onToggle}
                onSelect={onSelect}
                onMoveSelection={onMoveSelection}
                onRenameStart={onRenameStart}
                onRenameChange={onRenameChange}
                onRenameSubmit={onRenameSubmit}
                onRenameCancel={onRenameCancel}
                onDelete={onDelete}
                onCreate={onCreate}
                dragNodeId={dragNodeId}
                dropTarget={dropTarget}
                onDragStartNode={onDragStartNode}
                onDragHoverNode={onDragHoverNode}
                onDropOnNode={onDropOnNode}
                onContextMenuNode={onContextMenuNode}
              />
            ))}
          </ul>
        </div>
      )}
    </li>
  )
})

export default Folder
