import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Search,
  FolderPlus,
  FilePlus2,
  ChevronRight,
  RefreshCw,
  Minimize2,
  Maximize2,
  FolderSearch,
  GripVertical,
  Pencil,
  Trash2,
} from 'lucide-react'
import Folder from './Folder'
import { initialTree } from '../data/initialTree'
import { loadExplorerState, saveExplorerState } from '../db/folderDb'
import {
  addNodeByParentId,
  collectFolderIds,
  countTreeStats,
  filterTree,
  findNodeById,
  findPathById,
  flattenVisibleTree,
  listNodeIdsById,
  makeNode,
  moveNodeById,
  removeNodeById,
  renameNodeById,
} from '../utils/treeUtils'

const toSet = (values) => new Set(Array.isArray(values) ? values : [])

function Explorer() {
  const [tree, setTree] = useState(initialTree)
  const [expandedIds, setExpandedIds] = useState(new Set(['root']))
  const [selectedId, setSelectedId] = useState('root')
  const [searchQuery, setSearchQuery] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [draftName, setDraftName] = useState('')
  const [dragNodeId, setDragNodeId] = useState(null)
  const [dropTarget, setDropTarget] = useState(null)
  const [contextMenu, setContextMenu] = useState(null)
  const [isDbHydrated, setIsDbHydrated] = useState(false)
  const searchInputRef = useRef(null)

  useEffect(() => {
    let mounted = true

    const hydrateFromDb = async () => {
      const savedState = await loadExplorerState()
      if (!mounted) {
        return
      }

      if (savedState?.tree) {
        setTree(savedState.tree)
        setExpandedIds(toSet(savedState.expandedIds?.length ? savedState.expandedIds : ['root']))
        setSelectedId(savedState.selectedId || 'root')
      }

      setIsDbHydrated(true)
    }

    hydrateFromDb()

    return () => {
      mounted = false
    }
  }, [])

  const activeSelectedId = useMemo(() => {
    return findNodeById(tree, selectedId) ? selectedId : 'root'
  }, [tree, selectedId])

  const activeExpandedIds = useMemo(() => {
    const validFolderIds = collectFolderIds(tree)
    const next = new Set([...expandedIds].filter((id) => validFolderIds.has(id)))
    next.add('root')
    return next
  }, [tree, expandedIds])

  useEffect(() => {
    if (!isDbHydrated) {
      return
    }

    saveExplorerState({
      tree,
      expandedIds: [...activeExpandedIds],
      selectedId: activeSelectedId,
    })
  }, [isDbHydrated, tree, activeExpandedIds, activeSelectedId])

  useEffect(() => {
    const onGlobalKeyDown = (event) => {
      const target = event.target
      const isTypingElement =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }

      if (event.key === '/' && !isTypingElement) {
        event.preventDefault()
        searchInputRef.current?.focus()
      }

      if (event.key === 'Escape') {
        setContextMenu(null)
      }
    }

    window.addEventListener('keydown', onGlobalKeyDown)
    return () => {
      window.removeEventListener('keydown', onGlobalKeyDown)
    }
  }, [])

  useEffect(() => {
    const closeMenu = () => setContextMenu(null)
    window.addEventListener('click', closeMenu)
    window.addEventListener('scroll', closeMenu, true)

    return () => {
      window.removeEventListener('click', closeMenu)
      window.removeEventListener('scroll', closeMenu, true)
    }
  }, [])

  const visibleTree = useMemo(() => {
    return filterTree(tree, searchQuery)
  }, [tree, searchQuery])

  const effectiveExpandedIds = useMemo(() => {
    if (!searchQuery.trim()) {
      return activeExpandedIds
    }

    if (!visibleTree) {
      return activeExpandedIds
    }

    const autoExpanded = collectFolderIds(visibleTree)
    return new Set([...activeExpandedIds, ...autoExpanded])
  }, [activeExpandedIds, searchQuery, visibleTree])

  const visibleNodeOrder = useMemo(() => {
    if (!visibleTree) {
      return []
    }

    return flattenVisibleTree(visibleTree, effectiveExpandedIds)
  }, [visibleTree, effectiveExpandedIds])

  const toggleNode = useCallback((nodeId, forceValue) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      const shouldExpand =
        typeof forceValue === 'boolean' ? forceValue : !next.has(nodeId)

      if (shouldExpand) {
        next.add(nodeId)
      } else {
        next.delete(nodeId)
      }

      return next
    })
  }, [])

  const selectNode = useCallback((nodeId) => {
    setSelectedId(nodeId)
  }, [])

  const moveSelection = useCallback(
    (direction) => {
      if (!visibleNodeOrder.length) {
        return
      }

      const currentIndex = visibleNodeOrder.indexOf(selectedId)
      const currentSafeIndex =
        currentIndex === -1 ? visibleNodeOrder.indexOf(activeSelectedId) : currentIndex
      const safeCurrentIndex = currentSafeIndex >= 0 ? currentSafeIndex : 0
      const nextIndex = Math.min(
        Math.max(safeCurrentIndex + direction, 0),
        visibleNodeOrder.length - 1,
      )

      setSelectedId(visibleNodeOrder[nextIndex])
    },
    [selectedId, activeSelectedId, visibleNodeOrder],
  )

  const renameStart = useCallback((nodeId, currentName) => {
    setContextMenu(null)
    setEditingId(nodeId)
    setDraftName(currentName)
  }, [])

  const renameCancel = useCallback(() => {
    setEditingId(null)
    setDraftName('')
  }, [])

  const renameSubmit = useCallback(
    (nodeId) => {
      if (!draftName.trim()) {
        renameCancel()
        return
      }

      setTree((prev) => renameNodeById(prev, nodeId, draftName))
      renameCancel()
    },
    [draftName, renameCancel],
  )

  const createNode = useCallback((parentId, isFolder) => {
    setContextMenu(null)
    const node = makeNode({
      isFolder,
      name: isFolder ? 'new-folder' : 'new-file.txt',
    })

    setTree((prev) => addNodeByParentId(prev, parentId, node))
    setExpandedIds((prev) => {
      const next = new Set(prev)
      next.add(parentId)
      return next
    })
    setSelectedId(node.id)
    setEditingId(node.id)
    setDraftName(node.name)
  }, [])

  const deleteNode = useCallback(
    (nodeId) => {
      if (nodeId === 'root') {
        return
      }

      setContextMenu(null)

      const subtreeIds = listNodeIdsById(tree, nodeId)
      setTree((prev) => removeNodeById(prev, nodeId))
      setExpandedIds((prev) => {
        const next = new Set(prev)
        for (const id of subtreeIds) {
          next.delete(id)
        }
        next.add('root')
        return next
      })

      if (subtreeIds.includes(activeSelectedId)) {
        setSelectedId('root')
      }

      if (subtreeIds.includes(editingId)) {
        renameCancel()
      }
    },
    [tree, activeSelectedId, editingId, renameCancel],
  )

  const onDragStartNode = useCallback((nodeId) => {
    setContextMenu(null)
    setDragNodeId(nodeId)
    setDropTarget(null)
  }, [])

  const onDragHoverNode = useCallback(
    (nodeId, mode) => {
      if (!dragNodeId) {
        return
      }

      if (!nodeId || nodeId === dragNodeId) {
        setDropTarget(null)
        return
      }

      const blockedIds = listNodeIdsById(tree, dragNodeId)
      if (blockedIds.includes(nodeId)) {
        setDropTarget(null)
        return
      }

      setDropTarget({ nodeId, mode })
    },
    [tree, dragNodeId],
  )

  const onDropOnNode = useCallback(
    (targetId, targetMode) => {
      if (!dragNodeId || dragNodeId === targetId) {
        setDragNodeId(null)
        setDropTarget(null)
        return
      }

      const blockedIds = listNodeIdsById(tree, dragNodeId)
      if (blockedIds.includes(targetId)) {
        setDragNodeId(null)
        setDropTarget(null)
        return
      }

      const mode = targetMode || 'inside'

      setTree((prev) => moveNodeById(prev, dragNodeId, targetId, mode))
      setExpandedIds((prev) => {
        const next = new Set(prev)
        if (mode === 'inside') {
          next.add(targetId)
        }
        next.add('root')
        return next
      })
      setSelectedId(dragNodeId)
      setDragNodeId(null)
      setDropTarget(null)
    },
    [tree, dragNodeId],
  )

  const openContextMenu = useCallback(
    (event, nodeId) => {
      event.preventDefault()
      setSelectedId(nodeId)
      setContextMenu({
        nodeId,
        x: event.clientX,
        y: event.clientY,
      })
    },
    [],
  )

  const contextNode = useMemo(() => {
    if (!contextMenu) {
      return null
    }

    return findNodeById(tree, contextMenu.nodeId)
  }, [tree, contextMenu])

  const selectedNode = useMemo(() => {
    return findNodeById(tree, activeSelectedId)
  }, [tree, activeSelectedId])

  const selectedPath = useMemo(() => {
    return findPathById(tree, activeSelectedId)
  }, [tree, activeSelectedId])

  const selectedIsFolder = Boolean(selectedNode?.isFolder)
  const stats = useMemo(() => countTreeStats(tree), [tree])

  const expandAll = useCallback(() => {
    setExpandedIds(collectFolderIds(tree))
  }, [tree])

  const collapseAll = useCallback(() => {
    setExpandedIds(new Set(['root']))
  }, [])

  const resetData = useCallback(() => {
    setTree(initialTree)
    setExpandedIds(new Set(['root']))
    setSelectedId('root')
    setSearchQuery('')
    renameCancel()
  }, [renameCancel])

  return (
    <main className="relative mx-auto min-h-screen w-full max-w-4xl px-4 py-10 text-slate-100 sm:px-6">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_20%,rgba(34,211,238,0.2),transparent_42%),radial-gradient(circle_at_85%_10%,rgba(56,189,248,0.15),transparent_40%),linear-gradient(160deg,#0a0f1f_0%,#111827_45%,#0b1220_100%)]" />

      <section className="rounded-2xl border border-slate-600/40 bg-slate-900/45 p-5 shadow-[0_18px_45px_rgba(2,6,23,0.55)] backdrop-blur-xl sm:p-6">
        <header className="mb-4 flex flex-col gap-4 border-b border-slate-700/60 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-cyan-200/70">Folder Traversal</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">Explorer</h1>
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-300/90">
              <span className="rounded-full border border-slate-600/80 bg-slate-800/80 px-2 py-0.5">
                {Math.max(0, stats.folders - 1)} folders
              </span>
              <span className="rounded-full border border-slate-600/80 bg-slate-800/80 px-2 py-0.5">
                {stats.files} files
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-600 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300/60 hover:bg-slate-700"
              onClick={() => createNode(selectedIsFolder ? activeSelectedId : 'root', true)}
            >
              <FolderPlus className="h-4 w-4" />
              Folder
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-600 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300/60 hover:bg-slate-700"
              onClick={() => createNode(selectedIsFolder ? activeSelectedId : 'root', false)}
            >
              <FilePlus2 className="h-4 w-4" />
              File
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-600 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300/60 hover:bg-slate-700"
              onClick={expandAll}
            >
              <Maximize2 className="h-4 w-4" />
              Expand
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-600 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300/60 hover:bg-slate-700"
              onClick={collapseAll}
            >
              <Minimize2 className="h-4 w-4" />
              Collapse
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-600 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300/60 hover:bg-slate-700"
              onClick={resetData}
            >
              <RefreshCw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </header>

        <nav className="mb-3 flex flex-wrap items-center gap-1 text-xs text-slate-400" aria-label="Selected path">
          {selectedPath.map((segment, index) => {
            const isLast = index === selectedPath.length - 1
            return (
              <div key={segment.id} className="inline-flex items-center gap-1">
                <button
                  type="button"
                  className={`rounded px-1.5 py-0.5 transition-colors ${
                    isLast ? 'bg-cyan-400/15 text-cyan-200' : 'hover:bg-slate-700/70 hover:text-slate-200'
                  }`}
                  onClick={() => setSelectedId(segment.id)}
                >
                  {segment.name}
                </button>
                {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
              </div>
            )
          })}
        </nav>

        <label className="mb-4 flex items-center gap-2 rounded-xl border border-slate-600/60 bg-slate-800/60 px-3 py-2 shadow-inner shadow-slate-950/40 focus-within:border-cyan-300/60 focus-within:ring-2 focus-within:ring-cyan-300/25">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            ref={searchInputRef}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search folders and files..."
            className="w-full bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-400"
            aria-label="Search folders and files"
          />
        </label>

        <div className="rounded-xl border border-slate-700/70 bg-slate-950/45 p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          {visibleTree ? (
            <ul role="tree" aria-label="Folder explorer" className="space-y-0.5">
              <Folder
                node={visibleTree}
                level={0}
                expandedIds={effectiveExpandedIds}
                selectedId={activeSelectedId}
                editingId={editingId}
                draftName={draftName}
                searchQuery={searchQuery}
                onToggle={toggleNode}
                onSelect={selectNode}
                onMoveSelection={moveSelection}
                onRenameStart={renameStart}
                onRenameChange={setDraftName}
                onRenameSubmit={renameSubmit}
                onRenameCancel={renameCancel}
                onDelete={deleteNode}
                onCreate={createNode}
                dragNodeId={dragNodeId}
                dropTarget={dropTarget}
                onDragStartNode={onDragStartNode}
                onDragHoverNode={onDragHoverNode}
                onDropOnNode={onDropOnNode}
                onContextMenuNode={openContextMenu}
              />
            </ul>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700/80 py-12 text-center">
              <FolderSearch className="h-6 w-6 text-slate-500" />
              <p className="text-sm text-slate-300">No files or folders match your search</p>
              <button
                type="button"
                className="rounded-md border border-slate-600 bg-slate-800 px-3 py-1 text-xs text-slate-200 transition-colors hover:bg-slate-700"
                onClick={() => setSearchQuery('')}
              >
                Clear search
              </button>
            </div>
          )}
        </div>

        <p className="mt-3 text-xs text-slate-400">
          Shortcuts: <span className="text-slate-300">Cmd/Ctrl + K</span> search, <span className="text-slate-300">F2</span> rename,{' '}
          <span className="text-slate-300">Delete</span> remove, <span className="text-slate-300">Arrow Up/Down</span> navigate, right-click for actions.
        </p>
      </section>

      {contextMenu && contextNode && (
        <div
          className="fixed z-50 min-w-52 rounded-xl border border-slate-600/80 bg-slate-900/95 p-1.5 shadow-[0_14px_36px_rgba(2,6,23,0.75)] backdrop-blur"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="px-2 py-1.5 text-[11px] uppercase tracking-[0.16em] text-slate-400">{contextNode.name}</div>

          {contextNode.isFolder && (
            <>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-slate-200 transition-colors hover:bg-slate-700/70"
                onClick={() => createNode(contextNode.id, true)}
              >
                <FolderPlus className="h-4 w-4" />
                New folder
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-slate-200 transition-colors hover:bg-slate-700/70"
                onClick={() => createNode(contextNode.id, false)}
              >
                <FilePlus2 className="h-4 w-4" />
                New file
              </button>
            </>
          )}

          {contextNode.id !== 'root' && (
            <>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-slate-200 transition-colors hover:bg-slate-700/70"
                onClick={() => renameStart(contextNode.id, contextNode.name)}
              >
                <Pencil className="h-4 w-4" />
                Rename
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-red-200 transition-colors hover:bg-red-500/20"
                onClick={() => deleteNode(contextNode.id)}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </>
          )}

          <div className="mt-1 flex items-center gap-2 rounded-md border border-slate-700/80 bg-slate-800/70 px-2 py-1.5 text-xs text-slate-300">
            <GripVertical className="h-3.5 w-3.5" />
            Drag this row to move in tree
          </div>
        </div>
      )}
    </main>
  )
}

export default Explorer
