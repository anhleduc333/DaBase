import { useState, type FormEvent } from 'react'
import { apiPost, ApiError } from './api/client'

export type User = { username: string; id: string; role: string }
export type Session = { authenticated: boolean; user: User | null }

export default function Account({
  user,
  onChange,
}: {
  user: User | null
  onChange: (value: User | null) => void
}) {
  const [register, setRegister] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [username, setUsername] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (user) {
        await apiPost<void>('/auth/logout/', {})
        onChange(null)
      } else if (register) {
        const account = await apiPost<User>(
          '/auth/register/',
          Object.fromEntries(form),
        )
        setUsername(account.username)
        setRegister(false)
        setNotice('Đã tạo tài khoản. Vui lòng đăng nhập để tiếp tục.')
      } else {
        const data = await apiPost<Session>(
          '/auth/login/',
          Object.fromEntries(form),
        )
        onChange(data.user)
      }
    } catch (e) {
      const payload =
        e instanceof ApiError
          ? (e.data as { error?: { message?: string } })
          : null
      setError(
        payload?.error?.message ||
          'Không nhận được phản hồi. Hãy tải lại trang để kiểm tra phiên.',
      )
    } finally {
      setBusy(false)
    }
  }

  const action = user ? 'Đăng xuất' : register ? 'Tạo tài khoản' : 'Đăng nhập'
  return (
    <form onSubmit={submit}>
      <h2 id="dialogTitle">{user ? 'Tài khoản' : action}</h2>
      {notice && <p role="status">{notice}</p>}
      {user ? (
        <p>{user.username}</p>
      ) : (
        <>
          <label>
            Tên đăng nhập
            <input
              required
              name="username"
              autoComplete="username"
              maxLength={150}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
          {register && (
            <label>
              Email
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                maxLength={254}
              />
            </label>
          )}
          <label>
            Mật khẩu
            <input
              key={action}
              name="password"
              type="password"
              required
              minLength={register ? 8 : 1}
              maxLength={1024}
              autoComplete={register ? 'new-password' : 'current-password'}
            />
          </label>
          {register && (
            <small>
              Ít nhất 8 ký tự, không chỉ gồm số hoặc giống tên đăng nhập.
            </small>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="submit" disabled={busy}>
        {busy ? 'Đang xử lý…' : action}
      </button>
      {!user && (
        <button
          type="button"
          className="switch"
          disabled={busy}
          onClick={() => {
            setRegister(!register)
            setError('')
            setNotice('')
          }}
        >
          {register
            ? 'Đã có tài khoản? Đăng nhập'
            : 'Chưa có tài khoản? Đăng ký'}
        </button>
      )}
    </form>
  )
}
