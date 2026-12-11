import { Orbit } from 'lucide-react';
import { Brand } from './Brand';
import styles from './auth.module.css';

export function AuthLayout({ children }) {
  return (
    <div className={styles.layout}>
      <aside className={styles.brandPanel}>
        <Brand to="/login" />
        <div className={styles.art} aria-hidden="true">
          <span /><span /><span />
          <Orbit size={60} strokeWidth={1} />
          <i /><i /><i /><i />
        </div>
        <div className={styles.brandCopy}>
          <p>Bring research<br />together.</p>
          <span>A shared workspace for academic teams, from the first proposal to publication.</span>
        </div>
      </aside>
      <main className={styles.main}>
        <div className={styles.formWrap}>
          <div className={styles.mobileBrand}><Brand to="/login" /></div>
          {children}
        </div>
      </main>
    </div>
  );
}
