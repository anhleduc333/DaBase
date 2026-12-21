import { useEffect, useRef, useState } from 'react'
import Account, { type Session, type User } from './Account'
import Health from './Health'
import { apiGet } from './api/client'

const tiers = [
  {
    name: 'Bình dân',
    image: 'cotton',
    title: ['Nhịp sống', 'tự do'],
    price: 'Dưới 500.000 ₫',
    text: 'Áo thun trắng dáng rộng và denim xanh bạc màu. Thêm một đôi sneaker đế thấp để giữ tổng thể nhẹ nhàng.',
  },
  {
    name: 'Tầm trung',
    image: 'ruby',
    title: ['Sắc đỏ', 'trầm'],
    price: 'Từ 500.000 đến dưới 2.000.000 ₫',
    text: 'Phối áo khoác đỏ rượu với áo dệt kim màu nâu sẫm. Quần suông tối màu giúp cân bằng độ bóng của lớp áo ngoài.',
  },
  {
    name: 'Cao cấp',
    image: 'coat',
    title: ['Dấu ấn', 'thành thị'],
    price: 'Từ 2.000.000 đến dưới 10.000.000 ₫',
    text: 'Áo khoác đen phom rộng tạo điểm nhấn ở vai và cổ. Giữ lớp trong đơn sắc và hoàn thiện bằng một đôi khuyên tai ánh vàng.',
  },
  {
    name: 'Xa xỉ',
    image: 'leather',
    title: ['Đường nét', 'độc bản'],
    price: 'Từ 10.000.000 ₫',
    text: 'Cổ áo dựng và chất liệu da ánh nhẹ tạo đường nét điêu khắc. Chọn phụ kiện nhỏ, tiết chế để tôn lên cấu trúc của áo.',
  },
]
const looks = [tiers[2], tiers[3], tiers[0], tiers[1]]
function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="23"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      style={{ transform: back ? 'rotate(180deg)' : undefined }}
    >
      <path d="M2 12h19m-7-7 7 7-7 7" />
    </svg>
  )
}
function Home() {
  const [active, setActive] = useState(0)
  const [panel, setPanel] = useState<'account' | 'look' | 'menu' | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [offline, setOffline] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const version = useRef(0)
  const look = looks[active]
  useEffect(() => {
    const refresh = () => {
      const current = ++version.current
      apiGet<Session>('/auth/session/')
        .then((data) => {
          if (current === version.current) {
            setUser(data.user)
            setOffline(false)
          }
        })
        .catch(() => {
          if (current === version.current) {
            setUser(null)
            setOffline(true)
          }
        })
    }
    refresh()
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
    }
  }, [])
  useEffect(() => {
    if (panel) dialog.current?.showModal()
    else dialog.current?.close()
  }, [panel])
  function select(i: number) {
    setActive(i)
    setPanel(null)
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }
  const nav = tiers.map((item) => (
    <button
      key={item.name}
      aria-pressed={item === look}
      onClick={() => select(looks.indexOf(item))}
    >
      {item.name}
    </button>
  ))
  return (
    <>
      <header>
        <button
          className="hamburger"
          aria-label="Mở danh mục"
          onClick={() => setPanel('menu')}
        >
          <span />
          <span />
        </button>
        <a className="wordmark" href="/">
          DaBase
        </a>
        <nav aria-label="Phân khúc">{nav}</nav>
        <button
          className="profile" data-signed-in={Boolean(user)}
          onClick={() => setPanel('account')}
          aria-label={user ? 'Tài khoản ' + user.username : 'Đăng nhập'}
        >
          <svg
            aria-hidden="true"
            width="23"
            height="23"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.55"
          >
            <circle cx="12" cy="7.6" r="4.1" />
            <path d="M4 21a8 7.5 0 0 1 16 0" />
          </svg>
          <span>{user?.username ?? 'Đăng nhập'}</span>
        </button>
      </header>
      <main>
        <section className="hero" aria-label="Cảm hứng thời trang">
          <img
            key={look.image}
            className="heroPhoto"
            src={'/editorial/' + look.image + '.webp'}
            alt=""
            fetchPriority="high"
          />
          <div className="heroCopy" aria-live="polite" key={active}>
            <div className="eyebrow">{look.name}</div>
            <h1>
              {look.title[0]}
              <br />
              <em>{look.title[1]}</em>
            </h1>
            <button className="explore" onClick={() => setPanel('look')}>
              Khám phá <Arrow />
            </button>
          </div>
          <div className="controls">
            <div className="meter">
              0{active + 1}
              <div>
                <span style={{ width: (active + 1) * 25 + '%' }} />
              </div>
              04
            </div>
            <div className="arrows">
              <button
                aria-label="Phong cách trước"
                onClick={() => setActive((active + 3) % 4)}
              >
                <Arrow back />
              </button>
              <button
                aria-label="Phong cách tiếp theo"
                onClick={() => setActive((active + 1) % 4)}
              >
                <Arrow />
              </button>
            </div>
          </div>
        </section>
        <section className="gallery">
          <h2>Khám phá theo phân khúc</h2>
          <div className="gridLooks">
            {tiers.map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  setActive(looks.indexOf(item))
                  setPanel('look')
                }}
              >
                <img
                  src={'/editorial/' + item.image + '.webp'}
                  alt=""
                  loading="lazy"
                />
                <span>
                  {item.name}
                  <Arrow />
                </span>
                <small>{item.price}</small>
              </button>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <a href="/" className="wordmark">
          DaBase
        </a>
        <button onClick={() => setPanel('account')}>
          {user ? 'Tài khoản' : 'Đăng nhập / Đăng ký'}
        </button>
      </footer>
      <dialog
        ref={dialog}
        aria-labelledby="dialogTitle"
        onCancel={() => setPanel(null)}
        onClick={(e) => {
          if (e.target === dialog.current) setPanel(null)
        }}
      >
        <div className="inner">
          <button
            className="close"
            aria-label="Đóng"
            onClick={() => setPanel(null)}
          >
            ×
          </button>
          {panel === 'account' && (
            <>
              {offline && (
                <p role="alert">
                  Không thể kiểm tra phiên. Hãy kiểm tra kết nối với máy chủ.
                </p>
              )}
              <Account
                user={user}
                onChange={(value) => {
                  version.current++
                  setUser(value)
                  setOffline(false)
                  setPanel(null)
                }}
              />
            </>
          )}
          {panel === 'menu' && (
            <div className="menu">
              <h2 id="dialogTitle">Phân khúc</h2>
              {nav}
            </div>
          )}
          {panel === 'look' && (
            <>
              <h2 id="dialogTitle">{look.name}</h2>
              <small>{look.price}</small>
              <img
                className="detail"
                src={'/editorial/' + look.image + '.webp'}
                alt={look.title.join(' ')}
              />
              <h3>{look.title.join(' ')}</h3>
              <p>{look.text}</p>
              <p>Chưa có sản phẩm đang bán trong phân khúc này.</p>
              <button
                className="submit"
                onClick={() => setActive((active + 1) % 4)}
              >
                Xem phân khúc tiếp theo
              </button>
            </>
          )}
        </div>
      </dialog>
    </>
  )
}
export default function App() {
  return /^\/health\/?$/.test(location.pathname) ? <Health /> : <Home />
}
