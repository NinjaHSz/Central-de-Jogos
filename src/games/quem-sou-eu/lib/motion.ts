import { useEffect } from 'react'

export type MotionPermission = 'granted' | 'denied' | 'unsupported'

type OrientationWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

export function motionSupported(): boolean {
  return typeof window !== 'undefined' && 'DeviceOrientationEvent' in window
}

/**
 * iOS só libera o sensor depois de um toque; Android não pede nada. O método
 * requestPermission não existe no lib.dom, por isso o cast abaixo.
 */
export async function requestMotion(): Promise<MotionPermission> {
  if (!motionSupported()) return 'unsupported'
  const ctor = window.DeviceOrientationEvent as OrientationWithPermission
  if (typeof ctor.requestPermission !== 'function') return 'granted'
  try {
    const answer = await ctor.requestPermission()
    return answer === 'granted' ? 'granted' : 'denied'
  } catch {
    return 'denied'
  }
}

type Options = {
  active: boolean
  onTilt: (beta: number) => void
}

/** Entrega o beta do sensor enquanto `active`; limpa o listener ao sair. */
export function useTilt({ active, onTilt }: Options) {
  useEffect(() => {
    if (!active) return
    const listen = (event: DeviceOrientationEvent) => {
      if (typeof event.beta === 'number') onTilt(event.beta)
    }
    window.addEventListener('deviceorientation', listen)
    return () => window.removeEventListener('deviceorientation', listen)
  }, [active, onTilt])
}
