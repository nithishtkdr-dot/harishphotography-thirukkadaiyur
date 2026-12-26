/// <reference types="vite/client" />

declare module 'virtual:gallery-media' {
  const media: Array<{
    path: string
    mediaType: 'image' | 'video'
    src?: string
  }>

  export default media
}
