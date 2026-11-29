declare module '*.png' {
  const value: string
  export default value
}

// declare module '*.png' {
//   const path: `${string}.png`
//   export = path
// }

declare module '*.jpg' {
  const value: string
  export default value
}

declare module '*.jpeg' {
  const value: string
  export default value
}

declare module '*.webp' {
  const value: string
  export default value
}

declare module '*.svg' {
  const path: `${string}.svg`
  export = path
}

declare module '*.css' {}

declare module '*.module.css' {
  // A record of class names to their corresponding CSS module classes
  const classes: { readonly [key: string]: string }
  export = classes
}

declare module 'nice-color-palettes' {
  const palettes: readonly (readonly string[])[]
  export default palettes
}
