import { useEffect, useRef, useState } from 'react'
import Account, { type Session, type User } from './Account'
import Health from './Health'
import { apiGet } from './api/client'
import Runway from './Runway'
import { tiers, link, photo, products } from './wardrobe'
const money = (n: number) => n.toLocaleString('vi-VN') + ' ₫'
function Home() {
  const [route, setRoute] = useState(location.hash)
  const [panel, setPanel] = useState<
    'account' | 'search' | 'menu' | 'detail' | null
  >(null)
  const [item, setItem] = useState(products[0])
  const [query, setQuery] = useState('')
  const tier = tiers.findIndex((_, i) => link(i) === route)
  useEffect(() => {
    function navigate() {
      setRoute(location.hash)
      setPanel(null)
      requestAnimationFrame(() => {
        if (location.hash === '#looks')
          document.getElementById('looks')?.scrollIntoView()
        else scrollTo(0, 0)
      })
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  const [user, setUser] = useState<User | null>(null)
  const [offline, setOffline] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const version = useRef(0)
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
  function detail(p: typeof item) {
    setItem(p)
    setPanel('detail')
  }
  const results = products.filter((p) =>
    p.name.toLowerCase().includes(query.toLowerCase().trim()),
  )
  return (
    <>
      <header>
        <button
          aria-label={user?.username ?? 'Tài khoản'}
          title={user?.username ?? 'Tài khoản'}
          onClick={() => setPanel('account')}
        >
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="7" r="4.2" />
            <path d="M3 22a9 9 0 0118 0" />
          </svg>
          {user && <i />}
        </button>
        <a className="logo" href="#/" onClick={() => scrollTo(0, 0)}>
          DaBase
        </a>
        <nav>
          <button
            aria-label="Tìm kiếm"
            onClick={() => {
              setPanel('search')
              setQuery('')
            }}
          >
            <svg viewBox="0 0 24 24">
              <circle cx="10" cy="10" r="7.5" />
              <path d="m16 16 6 6" />
            </svg>
          </button>
          <button aria-label="Menu" onClick={() => setPanel('menu')}>
            <svg viewBox="0 0 24 24">
              <path d="M1 9h22M1 15h22" />
            </svg>
          </button>
        </nav>
      </header>
      <main>
        {tier < 0 ? (
          <Runway blocked={!!panel} />
        ) : (
          <section className="shop">
            <h1>{tiers[tier].name}</h1>
            <p>{tiers[tier].price}</p>
            <div className="gridShop">
              {products
                .filter((p) => p.tier === tier)
                .map((p) => (
                  <button key={p.id} onClick={() => detail(p)}>
                    <div>
                      <img
                        src={photo(p.look)}
                        alt=""
                        style={{ left: p.id % 2 ? '-84%' : '-9%' }}
                      />
                    </div>
                    {p.name}
                    <small>{money(p.price)}</small>
                  </button>
                ))}
            </div>
            <a href="#looks">← Xem các bộ sưu tập</a>
          </section>
        )}
      </main>
      <footer>
        <a href="#/" className="logo">
          DaBase
        </a>
        <div>
          <b>Thương hiệu liên kết</b>
          <p>Đang cập nhật</p>
        </div>
        <div>
          <b>Thông tin doanh nghiệp</b>
          <p>Địa chỉ: Đang cập nhật</p>
          <p>Mã số doanh nghiệp: Đang cập nhật</p>
        </div>
        <button onClick={() => scrollTo(0, 0)} aria-label="Về đầu trang">
          ↑
        </button>
      </footer>
      <dialog
        ref={dialog}
        aria-labelledby="dialogTitle"
        onCancel={() => setPanel(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setPanel(null)
        }}
      >
        <div className="inner">
          <button
            aria-label="Đóng"
            className="close"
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
            <>
              <h2 id="dialogTitle">DaBase</h2>
              {tiers.map((t, i) => (
                <a
                  key={t.name}
                  className="row"
                  href={link(i)}
                  onClick={() => {
                    setPanel(null)
                    scrollTo(0, 0)
                  }}
                >
                  {t.name} ↗<small>{t.price}</small>
                </a>
              ))}
              <a className="row" href="#/" onClick={() => setPanel(null)}>
                Trang chủ
              </a>
            </>
          )}
          {panel === 'search' && (
            <>
              <h2 id="dialogTitle">Tìm kiếm</h2>
              <input
                aria-label="Tên sản phẩm"
                placeholder="Tên sản phẩm"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {results.map((p) => (
                <button className="row" key={p.id} onClick={() => detail(p)}>
                  {p.name}
                  <small>{money(p.price)}</small>
                </button>
              ))}
              {!results.length && <p>Không tìm thấy sản phẩm.</p>}
            </>
          )}
          {panel === 'detail' && (
            <>
              <h2 id="dialogTitle">{item.name}</h2>
              <img
                className="detail"
                src={photo(item.look)}
                alt="Gợi ý phối đồ"
              />
              {money(item.price)}
              <a
                className="row"
                href={link(item.tier)}
                onClick={() => setPanel(null)}
              >
                {tiers[item.tier].name} ↗
              </a>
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
