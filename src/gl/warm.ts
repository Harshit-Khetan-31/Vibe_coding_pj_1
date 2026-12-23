import type { Camera, Scene, WebGLRenderer, WebGLRenderTarget } from 'three'

/**
 * Shaders, compiled before anything is drawn with them.
 *
 * Drawing with a program that is not linked yet stops the page until it is, and
 * the clouds alone take a couple of seconds on some drivers, which would freeze
 * the signature halfway through a letter. `compileAsync` hands them to the driver
 * and waits without blocking, so the canvas draws nothing until this resolves.
 */

type Pass = { scene: Scene; camera: Camera; target: WebGLRenderTarget }

/** Scenes drawn off to the side, which the main one does not know about. */
const passes = new Set<Pass>()

export function warmWith(pass: Pass): () => void {
  passes.add(pass)
  return () => passes.delete(pass)
}

export async function warm(gl: WebGLRenderer, scene: Scene, camera: Camera): Promise<void> {
  const jobs = [...passes].map((pass) => {
    // the program depends on what it draws into, and that is read straight away
    gl.setRenderTarget(pass.target)
    const job = gl.compileAsync(pass.scene, pass.camera)
    gl.setRenderTarget(null)
    return job
  })
  jobs.push(gl.compileAsync(scene, camera))
  await Promise.all(jobs)
}
