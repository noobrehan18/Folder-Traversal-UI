# Folder Traversal UI

A modern folder explorer built with React and Tailwind CSS. It shows a nested tree of folders and files, supports expand/collapse, search, add, rename, delete, drag-and-drop moving, and right-click actions. Folder data is stored in IndexedDB so it persists after refresh.

## Tech Stack

- React
- Tailwind CSS
- IndexedDB for local persistence
- Lucide icons

## Main Features

- Recursive rendering for unlimited nested folders
- Expand/collapse on click
- Add file or folder inside any directory
- Inline rename and delete
- Search with highlighted matches
- Drag and drop to move items
- Right-click context menu for quick actions
- Keyboard support for accessibility
- Dark premium sidebar-style UI

## How It Works

- The folder structure is stored as a tree.
- A recursive component renders each node and its children.
- Expanded folder IDs are tracked in state.
- Clicking a folder toggles its ID in the expanded set.
- IndexedDB stores the tree so data remains after reload.

## Run Locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Short Summary

This project demonstrates how recursion and state can be used to build a clean, interactive folder traversal UI similar to a real file explorer.
