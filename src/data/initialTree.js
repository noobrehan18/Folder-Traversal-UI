export const initialTree = {
  id: 'root',
  name: 'workspace',
  isFolder: true,
  children: [
    {
      id: 'src',
      name: 'src',
      isFolder: true,
      children: [
        {
          id: 'src-components',
          name: 'components',
          isFolder: true,
          children: [
            {
              id: 'src-components-explorer',
              name: 'Explorer.jsx',
              isFolder: false,
              children: [],
            },
            {
              id: 'src-components-folder',
              name: 'Folder.jsx',
              isFolder: false,
              children: [],
            },
          ],
        },
        {
          id: 'src-pages',
          name: 'pages',
          isFolder: true,
          children: [
            {
              id: 'src-pages-home',
              name: 'Home.jsx',
              isFolder: false,
              children: [],
            },
            {
              id: 'src-pages-settings',
              name: 'Settings.jsx',
              isFolder: false,
              children: [],
            },
          ],
        },
        {
          id: 'src-main',
          name: 'main.jsx',
          isFolder: false,
          children: [],
        },
      ],
    },
    {
      id: 'docs',
      name: 'docs',
      isFolder: true,
      children: [
        {
          id: 'docs-guides',
          name: 'guides',
          isFolder: true,
          children: [
            {
              id: 'docs-guides-onboarding',
              name: 'onboarding.md',
              isFolder: false,
              children: [],
            },
            {
              id: 'docs-guides-style',
              name: 'style-guide.md',
              isFolder: false,
              children: [],
            },
          ],
        },
        {
          id: 'docs-changelog',
          name: 'changelog.md',
          isFolder: false,
          children: [],
        },
      ],
    },
    {
      id: 'package',
      name: 'package.json',
      isFolder: false,
      children: [],
    },
  ],
}
