import { Link } from 'react-router-dom'
import styles from './MenuIntro.module.css'

// Хлібні крихти, заголовок сторінки та елемент праворуч (пошук або посилання)
export default function MenuIntro({ crumb, title, mobileTitle, subtitle, mobileSubtitle, hideCrumbsOnMobile, children }) {
  return (
    <div className={styles.intro}>
      <nav className={`${styles.crumbs} ${hideCrumbsOnMobile ? styles.desktopOnly : ''}`} aria-label="Навігаційний ланцюжок">
        <Link to="/">Головна</Link>
        <span aria-hidden="true">›</span>
        <span>{crumb}</span>
      </nav>

      <div className={styles.row}>
        <div>
          <h1 className={styles.title}>
            <span className={mobileTitle && styles.desktop}>{title}</span>
            {mobileTitle && <span className={styles.mobile}>{mobileTitle}</span>}
          </h1>
          {subtitle && (
            <p className={styles.subtitle}>
              <span className={mobileSubtitle && styles.desktop}>{subtitle}</span>
              {mobileSubtitle && <span className={styles.mobile}>{mobileSubtitle}</span>}
            </p>
          )}
        </div>
        {children}
      </div>
    </div>
  )
}
