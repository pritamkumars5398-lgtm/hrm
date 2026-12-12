import { io, type Socket } from 'socket.io-client'
import { env, hasBackend } from './env'
import type { NotificationItem } from '@/services/notificationsService'

let socket: Socket | null = null

/**
 * Vercel serverless functions do not host Socket.IO. Connecting there only
 * produces 404 noise in the console — skip the client entirely for those APIs.
 */
function supportsSocketIo(baseUrl: string): boolean {
  try {
    const host = new URL(baseUrl).hostname
    return !host.endsWith('.vercel.app')
  } catch {
    return false
  }
}

/** One shared connection for the whole app — every subscriber attaches to
 *  the same socket rather than opening one each. */
function getSocket(): Socket | null {
  if (!hasBackend || !env.apiBaseUrl) return null
  if (!supportsSocketIo(env.apiBaseUrl)) return null
  if (socket) return socket

  socket = io(env.apiBaseUrl, {
    // The httpOnly JWT cookie is what authenticates the handshake — same
    // credential as every REST call, just read from the socket.io handshake
    // instead of an Express request (see NotificationsGateway).
    withCredentials: true,
    reconnectionAttempts: 3,
  })

  return socket
}

/**
 * The real-time channel for an already-open tab — a notification lands here
 * the instant it's created server-side, no polling delay. Returns an
 * unsubscribe function; silently no-ops with no backend configured.
 */
export function subscribeToNotifications(onNotification: (notification: NotificationItem) => void): () => void {
  const instance = getSocket()
  if (!instance) return () => {}

  instance.on('notification', onNotification)
  return () => {
    instance.off('notification', onNotification)
  }
}
