import { useEffect, useState } from 'react'
import { getHealth, type HealthResponse } from './api/health'

function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true

    async function checkHealth() {
      try {
        const data = await getHealth()

        if (active) {
          setHealth(data)
        }
      } catch {
        if (active) {
          setError(true)
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void checkHealth()

    return () => {
      active = false
    }
  }, [retry])

  function handleRetry() {
    setLoading(true)
    setError(false)
    setHealth(null)
    setRetry((previous) => previous + 1)
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-100 p-6">
      <section className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
        <h1 className="text-center text-4xl font-bold tracking-tight">
          DaBase
        </h1>

        <p className="mt-2 text-center text-sm text-neutral-500">
          Trạng thái hệ thống
        </p>

        <div className="mt-8" aria-live="polite">
          {loading && (
            <p className="text-center text-neutral-500">
              Đang kiểm tra kết nối...
            </p>
          )}

          {error && (
            <p className="text-center text-red-600">
              Không thể nhận phản hồi hợp lệ từ API.
            </p>
          )}

          {health && (
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Frontend</span>
                <span className="font-medium text-emerald-600">
                  Online
                </span>
              </div>

              <div className="flex justify-between">
                <span>Backend</span>
                <span
                  className={
                    health.services.backend === 'online'
                      ? 'font-medium text-emerald-600'
                      : 'font-medium text-red-600'
                  }
                >
                  {health.services.backend === 'online'
                    ? 'Online'
                    : 'Offline'}
                </span>
              </div>

              <div className="flex justify-between">
                <span>PostgreSQL</span>
                <span
                  className={
                    health.services.database === 'online'
                      ? 'font-medium text-emerald-600'
                      : 'font-medium text-red-600'
                  }
                >
                  {health.services.database === 'online'
                    ? 'Online'
                    : 'Offline'}
                </span>
              </div>

              <div className="border-t border-neutral-200 pt-4">
                <p
                  className={
                    health.status === 'healthy'
                      ? 'text-center font-semibold text-emerald-600'
                      : 'text-center font-semibold text-red-600'
                  }
                >
                  {health.status === 'healthy'
                    ? 'Hệ thống hoạt động bình thường'
                    : 'Hệ thống đang gặp sự cố'}
                </p>

                <p className="mt-3 text-center text-xs text-neutral-500">
                  {new Date(health.timestamp).toLocaleString('vi-VN')}
                </p>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleRetry}
          disabled={loading}
          className="mt-8 w-full cursor-pointer rounded-lg bg-black py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Đang kiểm tra...' : 'Kiểm tra lại'}
        </button>
      </section>
    </main>
  )
}

export default App