const normalizeName = (value) => value.trim()

export const makeNode = ({ name, isFolder }) => ({
  id:
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  name: normalizeName(name),
  isFolder,
  children: [],
})

export const renameNodeById = (node, nodeId, name) => {
  const nextName = normalizeName(name)
  if (!nextName) {
    return node
  }

  if (node.id === nodeId) {
    return { ...node, name: nextName }
  }

  if (!node.isFolder || !node.children.length) {
    return node
  }

  let changed = false
  const nextChildren = node.children.map((child) => {
    const updatedChild = renameNodeById(child, nodeId, nextName)
    if (updatedChild !== child) {
      changed = true
    }
    return updatedChild
  })

  return changed ? { ...node, children: nextChildren } : node
}

export const addNodeByParentId = (node, parentId, newNode) => {
  if (node.id === parentId && node.isFolder) {
    return {
      ...node,
      children: [...node.children, newNode],
    }
  }

  if (!node.isFolder || !node.children.length) {
    return node
  }

  let changed = false
  const nextChildren = node.children.map((child) => {
    const updatedChild = addNodeByParentId(child, parentId, newNode)
    if (updatedChild !== child) {
      changed = true
    }
    return updatedChild
  })

  return changed ? { ...node, children: nextChildren } : node
}

export const removeNodeById = (node, nodeId) => {
  if (!node.isFolder || !node.children.length) {
    return node
  }

  let changed = false
  const nextChildren = []

  for (const child of node.children) {
    if (child.id === nodeId) {
      changed = true
      continue
    }

    const updatedChild = removeNodeById(child, nodeId)
    if (updatedChild !== child) {
      changed = true
    }
    nextChildren.push(updatedChild)
  }

  return changed ? { ...node, children: nextChildren } : node
}

export const collectFolderIds = (node, bucket = new Set()) => {
  if (node.isFolder) {
    bucket.add(node.id)
    for (const child of node.children) {
      collectFolderIds(child, bucket)
    }
  }

  return bucket
}

export const filterTree = (node, query) => {
  const normalizedQuery = query.trim().toLowerCase()
  if (!normalizedQuery) {
    return node
  }

  const selfMatch = node.name.toLowerCase().includes(normalizedQuery)

  if (!node.isFolder) {
    return selfMatch ? node : null
  }

  const filteredChildren = node.children
    .map((child) => filterTree(child, normalizedQuery))
    .filter(Boolean)

  if (selfMatch || filteredChildren.length > 0) {
    return { ...node, children: filteredChildren }
  }

  return null
}

export const findNodeById = (node, nodeId) => {
  if (node.id === nodeId) {
    return node
  }

  if (!node.isFolder || !node.children.length) {
    return null
  }

  for (const child of node.children) {
    const result = findNodeById(child, nodeId)
    if (result) {
      return result
    }
  }

  return null
}

export const findPathById = (node, nodeId, trail = []) => {
  const nextTrail = [...trail, node]

  if (node.id === nodeId) {
    return nextTrail
  }

  if (!node.isFolder || !node.children.length) {
    return []
  }

  for (const child of node.children) {
    const result = findPathById(child, nodeId, nextTrail)
    if (result.length) {
      return result
    }
  }

  return []
}

export const listNodeIdsById = (node, nodeId) => {
  if (node.id === nodeId) {
    const ids = []
    const collect = (value) => {
      ids.push(value.id)
      if (!value.isFolder) {
        return
      }

      for (const child of value.children) {
        collect(child)
      }
    }

    collect(node)
    return ids
  }

  if (!node.isFolder || !node.children.length) {
    return []
  }

  for (const child of node.children) {
    const result = listNodeIdsById(child, nodeId)
    if (result.length) {
      return result
    }
  }

  return []
}

export const countTreeStats = (node) => {
  if (!node.isFolder) {
    return { folders: 0, files: 1 }
  }

  let folders = 1
  let files = 0

  for (const child of node.children) {
    const childStats = countTreeStats(child)
    folders += childStats.folders
    files += childStats.files
  }

  return { folders, files }
}

export const flattenVisibleTree = (node, expandedIds, bucket = []) => {
  bucket.push(node.id)

  if (!node.isFolder || !expandedIds.has(node.id)) {
    return bucket
  }

  for (const child of node.children) {
    flattenVisibleTree(child, expandedIds, bucket)
  }

  return bucket
}

const detachNodeById = (node, nodeId) => {
  if (!node.isFolder || !node.children.length) {
    return { nextNode: node, detachedNode: null }
  }

  let detachedNode = null
  let changed = false
  const nextChildren = []

  for (const child of node.children) {
    if (child.id === nodeId) {
      detachedNode = child
      changed = true
      continue
    }

    const result = detachNodeById(child, nodeId)
    if (result.detachedNode) {
      detachedNode = result.detachedNode
    }
    if (result.nextNode !== child) {
      changed = true
    }
    nextChildren.push(result.nextNode)
  }

  return {
    nextNode: changed ? { ...node, children: nextChildren } : node,
    detachedNode,
  }
}

const insertIntoFolderById = (node, folderId, insertNode) => {
  if (node.id === folderId && node.isFolder) {
    return { ...node, children: [...node.children, insertNode] }
  }

  if (!node.isFolder || !node.children.length) {
    return node
  }

  let changed = false
  const nextChildren = node.children.map((child) => {
    const updatedChild = insertIntoFolderById(child, folderId, insertNode)
    if (updatedChild !== child) {
      changed = true
    }
    return updatedChild
  })

  return changed ? { ...node, children: nextChildren } : node
}

const insertBeforeNodeById = (node, targetId, insertNode) => {
  if (!node.isFolder || !node.children.length) {
    return node
  }

  const index = node.children.findIndex((child) => child.id === targetId)
  if (index !== -1) {
    const nextChildren = [...node.children]
    nextChildren.splice(index, 0, insertNode)
    return { ...node, children: nextChildren }
  }

  let changed = false
  const nextChildren = node.children.map((child) => {
    const updatedChild = insertBeforeNodeById(child, targetId, insertNode)
    if (updatedChild !== child) {
      changed = true
    }
    return updatedChild
  })

  return changed ? { ...node, children: nextChildren } : node
}

const insertAfterNodeById = (node, targetId, insertNode) => {
  if (!node.isFolder || !node.children.length) {
    return node
  }

  const index = node.children.findIndex((child) => child.id === targetId)
  if (index !== -1) {
    const nextChildren = [...node.children]
    nextChildren.splice(index + 1, 0, insertNode)
    return { ...node, children: nextChildren }
  }

  let changed = false
  const nextChildren = node.children.map((child) => {
    const updatedChild = insertAfterNodeById(child, targetId, insertNode)
    if (updatedChild !== child) {
      changed = true
    }
    return updatedChild
  })

  return changed ? { ...node, children: nextChildren } : node
}

export const moveNodeById = (tree, fromNodeId, toNodeId, mode) => {
  if (fromNodeId === toNodeId) {
    return tree
  }

  const detached = detachNodeById(tree, fromNodeId)
  if (!detached.detachedNode) {
    return tree
  }

  if (mode === 'inside') {
    return insertIntoFolderById(detached.nextNode, toNodeId, detached.detachedNode)
  }

  if (mode === 'before') {
    return insertBeforeNodeById(detached.nextNode, toNodeId, detached.detachedNode)
  }

  if (mode === 'after') {
    return insertAfterNodeById(detached.nextNode, toNodeId, detached.detachedNode)
  }

  return tree
}
